import "server-only";
import {randomUUID} from "node:crypto";
import {paddlePageConfig} from "./paddle-page-config";
export type PaddlePlan="starter"|"premium"|"advanced";
type User={id:string;email:string};
type Attempt={id:string;user_id:string;price_id:string;customer_id:string|null;transaction_id:string|null;closed_at:string|null};
export type PaddleSubscription={provider:"paddle";id:string;customer:string;status:string;paddlePlan:PaddlePlan|null;verifiedPaid:boolean;cancel_at_period_end:boolean;created:number};
const entity=(v:unknown,prefix:string):v is string=>typeof v==="string"&&new RegExp("^"+prefix+"_[a-z0-9]{26}$").test(v);
export const paddleSelected=()=>process.env.VERCEL_ENV==="preview"&&!!(process.env.PADDLE_ENVIRONMENT||process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN);
export const paddleFulfillmentEnabled=()=>paddleSelected()&&process.env.PADDLE_ENVIRONMENT==="sandbox"&&process.env.PADDLE_FULFILLMENT_ENABLED==="true";
export class PaddleFlowError extends Error{constructor(public status:number,message:string){super(message);}}
class ProviderError extends Error{constructor(public status:number,public code:string){super("Paddle API unavailable");}}
function config(){const key=process.env.PADDLE_API_KEY;if(!paddleSelected()||process.env.PADDLE_ENVIRONMENT!=="sandbox"||!key?.includes("_sdbx"))throw new PaddleFlowError(503,"Sandbox billing is not configured.");return key;}
export async function paddleRequest(path:string,method="GET",body?:unknown){
 const key=config();
 const r=await fetch("https://sandbox-api.paddle.com"+path,{method,headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},...(body!==undefined?{body:JSON.stringify(body)}:{}),cache:"no-store",signal:AbortSignal.timeout(8000)});
 const d=await r.json().catch(()=>({}));
 if(!r.ok){const code=typeof d.error?.code==="string"&&/^[a-z0-9_]{1,80}$/.test(d.error.code)?d.error.code:"unknown";console.warn("[PADDLE_SANDBOX]",JSON.stringify({method,status:r.status,code}));throw new ProviderError(r.status,code);}
 return d.data;
}
async function db(table:string,params:Record<string,string>,method="GET",body?:unknown){
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw new PaddleFlowError(503,"Billing database unavailable.");
 const r=await fetch(url+"/rest/v1/"+table+"?"+new URLSearchParams(params),{method,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=representation"},...(body!==undefined?{body:JSON.stringify(body)}:{}),cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(r.status===409)throw new PaddleFlowError(409,"Another checkout is already reserved. Refresh your account.");
 if(!r.ok)throw new PaddleFlowError(503,"Billing database unavailable.");
 return r.json();
}
const attempts=(userId:string):Promise<Attempt[]>=>db("sm_paddle_preview_checkout",{user_id:"eq."+userId,closed_at:"is.null",limit:"1"});
const sameEmail=(a:unknown,b:string)=>typeof a==="string"&&a.trim().toLowerCase()===b.trim().toLowerCase();
async function ownedCustomer(user:User){
 const rows=await db("sm_paddle_preview_customer",{user_id:"eq."+user.id,limit:"1"});
 if(rows[0]){
 const c=await paddleRequest("/customers/"+rows[0].customer_id);
 if(!entity(c?.id,"ctm")||c.id!==rows[0].customer_id||!sameEmail(c.email,user.email)||c.status!=="active")throw new PaddleFlowError(409,"Billing email differs from your verified account. Contact support.");
 return c.id as string;
 }
 let candidates=await paddleRequest("/customers?"+new URLSearchParams({email:user.email,status:"active",per_page:"10"}));
 if(!Array.isArray(candidates))throw new PaddleFlowError(503,"Customer lookup unavailable.");
 candidates=candidates.filter(c=>sameEmail(c.email,user.email)&&c.status==="active");
 if(candidates.length>1)throw new PaddleFlowError(409,"Multiple billing accounts found. Contact support.");
 let c=candidates[0];
 if(!c)c=await paddleRequest("/customers","POST",{email:user.email});
 if(!entity(c?.id,"ctm")||!sameEmail(c.email,user.email))throw new PaddleFlowError(503,"Customer verification failed.");
 // Do not automatically claim previously paid subscriptions or payment history.
 const previous=await paddleRequest("/subscriptions?"+new URLSearchParams({customer_id:c.id,per_page:"10"}));
 if(!Array.isArray(previous)||previous.length)throw new PaddleFlowError(409,"A previous Paddle subscription exists. Use a fresh test account or contact support.");
 await db("sm_paddle_preview_customer",{},"POST",{user_id:user.id,customer_id:c.id});
 return c.id as string;
}
const priceMatch=(items:any,price:string)=>Array.isArray(items)&&items.length===1&&items[0].quantity===1&&(items[0].price?.id||items[0].price_id)===price;
const pricePlan=(id:string):PaddlePlan|null=>{
 const plans=[["starter",process.env.PADDLE_STARTER_MONTH_PRICE_ID,process.env.PADDLE_STARTER_YEAR_PRICE_ID],["premium",process.env.PADDLE_PRO_MONTH_PRICE_ID,process.env.PADDLE_PRO_YEAR_PRICE_ID],["advanced",process.env.PADDLE_ADVANCED_MONTH_PRICE_ID,process.env.PADDLE_ADVANCED_YEAR_PRICE_ID]];
 return (plans.find(p=>p.slice(1).includes(id))?.[0] as PaddlePlan|undefined)||null;
};
function ownedTransaction(t:any,row:Attempt){return entity(t?.id,"txn")&&t.id===row.transaction_id&&entity(t.customer_id,"ctm")&&t.customer_id===row.customer_id&&t.collection_mode==="automatic"&&priceMatch(t.items,row.price_id);}
function noRefund(t:any){
 return (t.adjustments===undefined||t.adjustments===null||Array.isArray(t.adjustments))&&!(t.adjustments||[]).some((a:any)=>["refund","chargeback","chargeback_warning"].includes(a.action)&&!["rejected","reversed"].includes(a.status));
}
const paid=(t:any)=>t?.status==="completed"&&Number(t.details?.totals?.grand_total)>0&&noRefund(t);
const stamp=(v:unknown)=>typeof v==="string"?Date.parse(v):NaN;
async function activePaid(row:Attempt,t:any,s:any){
 if(s.status!=="active"||!Number.isFinite(stamp(s.current_billing_period?.starts_at))||!(stamp(s.current_billing_period?.ends_at)>Date.now()))return false;
 const start=stamp(s.current_billing_period.starts_at),end=stamp(s.current_billing_period.ends_at);
 if(t.billing_period&&stamp(t.billing_period.starts_at)===start&&stamp(t.billing_period.ends_at)===end)return paid(t);
 if(!t.billing_period&&Math.abs(start-stamp(t.billed_at||t.updated_at))<3600000)return paid(t);
 const list=await paddleRequest("/transactions?"+new URLSearchParams({subscription_id:s.id,status:"completed",per_page:"30"}));
 if(!Array.isArray(list))return false;
 const current=list.find(x=>entity(x.id,"txn")&&x.subscription_id===s.id&&x.customer_id===row.customer_id&&priceMatch(x.items,row.price_id)&&stamp(x.billing_period?.starts_at)===start&&stamp(x.billing_period?.ends_at)===end);
 if(!current)return false;
 const verified=await paddleRequest("/transactions/"+current.id+"?include=adjustments");
 return verified.id===current.id&&verified.subscription_id===s.id&&verified.customer_id===row.customer_id&&priceMatch(verified.items,row.price_id)&&paid(verified);
}
async function subscriptionFor(row:Attempt):Promise<PaddleSubscription|null>{
 if(!row.transaction_id||!row.customer_id)return null;
 const t=await paddleRequest("/transactions/"+row.transaction_id+"?include=adjustments");
 if(!ownedTransaction(t,row)||t.status!=="completed"||!entity(t.subscription_id,"sub"))return null;
 const s=await paddleRequest("/subscriptions/"+t.subscription_id);
 if(s.id!==t.subscription_id||s.customer_id!==row.customer_id)return null;
 const plan=priceMatch(s.items,row.price_id)?pricePlan(row.price_id):null;
 return {provider:"paddle",id:s.id,customer:s.customer_id,status:s.status,paddlePlan:plan,verifiedPaid:!!plan&&await activePaid(row,t,s),cancel_at_period_end:s.scheduled_change?.action==="cancel",created:Math.floor(stamp(s.created_at)/1000)||0};
}
export async function paddleSubscriptions(userId:string){config();const rows=await attempts(userId);if(!rows.length)return [];const s=await subscriptionFor(rows[0]);return s?[s]:[];}
async function close(row:Attempt){await db("sm_paddle_preview_checkout",{id:"eq."+row.id,closed_at:"is.null"},"PATCH",{closed_at:new Date().toISOString()});}
export async function preparePaddleCheckout(user:User,priceId:string){
 config();const catalog=await paddlePageConfig();
 if(!catalog.tiers.some(t=>Object.values(t.priceId).includes(priceId))||!entity(priceId,"pri"))throw new PaddleFlowError(400,"Unknown or unverified price.");
 const [old]=await attempts(user.id);
 if(old){
 if(!old.transaction_id)throw new PaddleFlowError(409,"Checkout preparation is reserved. Contact support if it does not finish.");
 const t=await paddleRequest("/transactions/"+old.transaction_id);
 if(!ownedTransaction(t,old))throw new PaddleFlowError(409,"Existing checkout needs review.");
 if(["draft","ready"].includes(t.status)){
 if(old.price_id!==priceId)throw new PaddleFlowError(409,"You already have a pending checkout. Cancel it in your account before choosing another plan.");
 return old.transaction_id;
 }
 if(t.status==="canceled")await close(old);
 else if(t.status==="completed"){
 const s=await subscriptionFor(old);if(s?.status==="canceled")await close(old);else throw new PaddleFlowError(409,"You already have a subscription. Manage it in your account.");
 }else throw new PaddleFlowError(409,"Your payment is being processed. Check your account.");
 }
 const rowId=randomUUID();
 const inserted=await db("sm_paddle_preview_checkout",{},"POST",{id:rowId,user_id:user.id,price_id:priceId});
 if(inserted[0]?.id!==rowId)throw new PaddleFlowError(503,"Checkout reservation unavailable.");
 let started=false;
 try{
 const customer=await ownedCustomer(user);
 await db("sm_paddle_preview_checkout",{id:"eq."+rowId},"PATCH",{customer_id:customer});
 started=true;
 const t=await paddleRequest("/transactions","POST",{items:[{price_id:priceId,quantity:1}],customer_id:customer,collection_mode:"automatic",custom_data:{stylemuse_checkout:rowId}});
 if(!entity(t?.id,"txn")||t.customer_id!==customer||!priceMatch(t.items,priceId)||!["draft","ready"].includes(t.status))throw new PaddleFlowError(503,"Paddle returned an unexpected checkout.");
 const saved=await db("sm_paddle_preview_checkout",{id:"eq."+rowId,closed_at:"is.null"},"PATCH",{transaction_id:t.id});
 if(saved[0]?.transaction_id!==t.id)throw new PaddleFlowError(503,"Could not link checkout to your account.");
 return t.id as string;
 }catch(e){
 // A definite provider rejection cannot have created a transaction. An ambiguous timeout stays locked.
 if(!started||e instanceof ProviderError&&e.status>=400&&e.status<500&&e.status!==408&&e.status!==429)await db("sm_paddle_preview_checkout",{id:"eq."+rowId},"PATCH",{closed_at:new Date().toISOString()}).catch(()=>{});
 if(e instanceof ProviderError)throw new PaddleFlowError(502,"Paddle checkout: "+e.code+".");
 throw e;
 }
}
export async function cancelPendingPaddleCheckout(userId:string){
 const [row]=await attempts(userId);if(!row)return;
 if(!row.transaction_id)throw new PaddleFlowError(409,"Checkout preparation needs support.");
 const t=await paddleRequest("/transactions/"+row.transaction_id);
 if(!ownedTransaction(t,row)||!["draft","ready","canceled"].includes(t.status))throw new PaddleFlowError(409,"Only an unpaid draft checkout may be canceled.");
 if(t.status!=="canceled"){const canceled=await paddleRequest("/transactions/"+row.transaction_id,"PATCH",{status:"canceled"});if(canceled.status!=="canceled")throw new PaddleFlowError(503,"Could not cancel pending checkout.");}
 await close(row);
}
export async function paddlePortal(user:User){
 const subs=await paddleSubscriptions(user.id);if(!subs.length)throw new PaddleFlowError(409,"No linked Paddle subscription.");
 const [row]=await attempts(user.id);const c=await paddleRequest("/customers/"+row.customer_id);
 if(c.id!==row.customer_id||!sameEmail(c.email,user.email))throw new PaddleFlowError(403,"Billing email verification failed.");
 const portal=await paddleRequest("/customers/"+row.customer_id+"/portal-sessions","POST",{subscription_ids:subs.map(s=>s.id)});
 const u=new URL(portal.urls?.general?.overview);
 if(portal.customer_id!==row.customer_id||u.protocol!=="https:"||u.hostname!=="sandbox-customer-portal.paddle.com")throw new PaddleFlowError(503,"Paddle portal unavailable.");
 return u.toString();
}
export async function paddleCheckoutStatus(userId:string){const [row]=await attempts(userId);if(!row)return {pending:false,subscription:null};
 if(!row.transaction_id)return {pending:true,subscription:null};
 const t=await paddleRequest("/transactions/"+row.transaction_id);if(!ownedTransaction(t,row))throw new PaddleFlowError(409,"Checkout requires review.");
 const subscription=await subscriptionFor(row);
 return {pending:["draft","ready"].includes(t.status),subscription};
}
