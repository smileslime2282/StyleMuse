import "server-only";
import {NextRequest,NextResponse} from "next/server";
import {planCatalog} from "./plan-catalog";
import {aiBudget} from "./budget";
import {isPublicPrelaunch} from "./public-release";
import {billingConfig,stripeHeaders,allowedBillingOrigin} from "./billing-config";
import {paddleSelected,paddleSubscriptions,paddleFulfillmentEnabled} from "./paddle-billing";
export const noStore={"Cache-Control":"no-store"};
export function error(message:string,status:number){return NextResponse.json({error:message},{status,headers:noStore});}
export function trustedOrigin(req:NextRequest){
 const allowed=[process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL].filter(Boolean).map(h=>"https://"+h);
 if(process.env.VERCEL_ENV==="production")allowed.push("https://getstylemuse.app","https://www.getstylemuse.app");
 const origin=req.headers.get("origin");
 return origin&&allowed.includes(origin)?origin:null;
}
export async function verifiedUser(req:NextRequest){
 const token=req.cookies.get("sm_session")?.value;
 const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY;
 if(!token||!url||!key)return null;
 const res=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(!res.ok)return null;
 const u=await res.json();
 return typeof u.id==="string"&&/^[a-f0-9-]{36}$/i.test(u.id)&&typeof u.email==="string"&&u.email_confirmed_at?{id:u.id as string,email:u.email as string}:null;
}
async function searchSubscriptions(userId:string){
 const c=billingConfig();if(!c)return [];
 const {price,starterPrice}=c;
 const query=new URLSearchParams({query:"metadata['stylemuse_user_id']:'"+userId+"'",limit:"100"});
 const res=await fetch("https://api.stripe.com/v1/subscriptions/search?"+query,{headers:stripeHeaders(c),cache:"no-store"});
 if(!res.ok)throw Error("Subscription check unavailable");
 const data=await res.json();
 return (Array.isArray(data.data)?data.data:[]).filter((s:any)=>s.livemode===c.live&&s.metadata?.stylemuse_user_id===userId&&s.items?.data?.some((i:any)=>[price,starterPrice].includes(i.price?.id)));
}
export function stripeTestKey(){
 const key=process.env.STRIPE_SECRET_KEY;
 return process.env.VERCEL_ENV==="preview"&&key?.startsWith("sk_test_")?key:null;
}
function billingDb(){
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw Error("Billing database unavailable");
 return {url,headers:{apikey:key,Authorization:"Bearer "+key}};
}
export async function billingCustomer(userId:string):Promise<string|null>{
 const c=billingConfig();if(!c)return null;
 const {url,headers}=billingDb();
 const query=new URLSearchParams({environment:"eq."+c.environment,user_id:"eq."+userId,select:"customer_id"});
 const r=await fetch(url+"/rest/v1/sm_billing_customer?"+query,{headers,cache:"no-store"});
 if(!r.ok)throw Error("Billing account unavailable");
 const rows=await r.json();
 if(!Array.isArray(rows))throw Error("Invalid billing account");
 const id=rows[0]?.customer_id;
 return typeof id==="string"&&/^cus_[A-Za-z0-9]+$/.test(id)?id:null;
}
export async function subscriptions(userId:string){
 if(paddleSelected())return paddleSubscriptions(userId);
 const c=billingConfig();if(!c)return [];
 const {price,starterPrice}=c;
 const customer=await billingCustomer(userId);
 if(!customer)return searchSubscriptions(userId);
 const query=new URLSearchParams({customer,status:"all",limit:"100"});
 const r=await fetch("https://api.stripe.com/v1/subscriptions?"+query,{headers:stripeHeaders(c),cache:"no-store"});
 if(!r.ok)throw Error("Subscription check unavailable");
 const d=await r.json();
 return (Array.isArray(d.data)?d.data:[]).filter((s:any)=>s.livemode===c.live&&s.customer===customer&&s.metadata?.stylemuse_user_id===userId&&s.items?.data?.some((i:any)=>[price,starterPrice].includes(i.price?.id)));
}
export async function ensureBillingCustomer(user:{id:string,email:string}){
 const c=billingConfig();if(!c)throw Error("Billing unavailable");
 const existing=await billingCustomer(user.id);if(existing)return existing;
 const prior=await searchSubscriptions(user.id);
 const selected=prior.filter((s:any)=>typeof s.customer==="string"&&/^cus_[A-Za-z0-9]+$/.test(s.customer)).sort((a:any,b:any)=>Number(["active","past_due","unpaid","trialing","incomplete"].includes(b.status))-Number(["active","past_due","unpaid","trialing","incomplete"].includes(a.status))||b.created-a.created)[0];
 let customer=selected?.customer as string|undefined;
 if(!customer){
 const r=await fetch("https://api.stripe.com/v1/customers",{method:"POST",headers:{...stripeHeaders(c),"Content-Type":"application/x-www-form-urlencoded","Idempotency-Key":"stylemuse-"+c.environment+"-customer-"+user.id},body:new URLSearchParams({email:user.email,"metadata[stylemuse_user_id]":user.id}),cache:"no-store"});
 const d=await r.json();
 if(!r.ok||d.livemode!==c.live||typeof d.id!=="string"||!/^cus_[A-Za-z0-9]+$/.test(d.id))throw Error("Could not create test customer");
 customer=d.id;
 }
 const {url,headers}=billingDb();
 const saved=await fetch(url+"/rest/v1/sm_billing_customer?on_conflict=environment,user_id",{method:"POST",headers:{...headers,"Content-Type":"application/json",Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify({environment:c.environment,user_id:user.id,customer_id:customer}),cache:"no-store"});
 if(!saved.ok)throw Error("Could not link billing account");
 const linked=await billingCustomer(user.id);if(!linked)throw Error("Billing account unavailable");return linked;
}
export async function checkoutLease(userId:string,origin:string){
 const c=billingConfig();if(!c)throw Error("Billing unavailable");
 const {url,headers}=billingDb();
 const r=await fetch(url+"/rest/v1/rpc/sm_checkout_lease",{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({p_env:c.environment,p_user:userId,p_origin:origin}),cache:"no-store"});
 if(!r.ok)throw Error("Checkout unavailable");
 const d=await r.json(),a=d[0];
 if(typeof a?.attempt_id!=="string"||!allowedBillingOrigin(a.origin,c)||!Number.isFinite(Date.parse(a.expires_at)))throw Error("Invalid checkout attempt");
 return {id:a.attempt_id as string,origin:a.origin as string,expires:Math.floor(Date.parse(a.expires_at)/1000)};
}
export function membership(subs:any[]):"none"|"starter"|"premium"|"advanced"{
 if(paddleSelected()){
 if(!paddleFulfillmentEnabled())return "none";
 const eligible=subs.filter(s=>s.provider==="paddle"&&s.status==="active"&&s.verifiedPaid===true);
 return eligible.some(s=>s.paddlePlan==="advanced")?"advanced":eligible.some(s=>s.paddlePlan==="premium")?"premium":eligible.some(s=>s.paddlePlan==="starter")?"starter":"none";
 }
 const c=billingConfig();if(!c)return "none";
 const has=(p:string)=>subs.some(s=>s.status==="active"&&s.items?.data?.some((i:any)=>i.price?.id===p));
 return has(c.price)?"premium":has(c.starterPrice)?"starter":"none";
}
export async function isPremium(userId:string){return ["premium","advanced"].includes(membership(await subscriptions(userId)));}
export const limits={analysis:[1,30,100],image:[1,8,20],chat:[3,100,200]} as const;
export function planLimit(feature:keyof typeof limits,plan:ReturnType<typeof membership>){return planCatalog.find(p=>p.key===plan)?.[feature]||0;}
export async function reserve(req:NextRequest,feature:keyof typeof limits):Promise<NextResponse|null>{
 if(isPublicPrelaunch())return error("AI features are not yet available on the public website.",503);
 try{
 if(!trustedOrigin(req))return error("Invalid request origin.",403);
 const user=await verifiedUser(req);
 if(!user)return error("Please sign in with a verified email first.",401);
 const plan=membership(await subscriptions(user.id));
 if(plan==="none")return error("Choose a verified paid plan to use AI.",402);

 const env=process.env.VERCEL_ENV==="preview"?"preview":"production";
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return error("AI access is not configured.",503);
 const cap=aiBudget()[feature];if(!cap.daily||!cap.monthly)return error("AI requests are temporarily paused. Please try again later.",503);
 const res=await fetch(url+"/rest/v1/rpc/sm_reserve_usage_capped",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({p_env:env,p_user:user.id,p_feature:feature,p_limit:planLimit(feature,plan),p_global_limit:cap.daily,p_monthly_limit:cap.monthly}),cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(!res.ok)return error("AI access is temporarily unavailable.",503);
 if(await res.json()!==true)return error("Usage limit reached. Try again after the limit resets, or explore Premium.",429);
 return null;
 }catch{return error("AI access is temporarily unavailable.",503);}
}
