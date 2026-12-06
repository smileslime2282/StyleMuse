import {NextRequest,NextResponse} from "next/server";
import {trustedOrigin,verifiedUser,subscriptions,error,ensureBillingCustomer,checkoutLease} from "../../lib/access";
import {paddleSelected} from "../../lib/paddle-billing";
import {billingConfig,stripeHeaders,allowedBillingOrigin} from "../../lib/billing-config";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 if(paddleSelected())return error("Use Paddle checkout on the pricing page.",409);
 const c=billingConfig();if(!c)return error("Checkout is not enabled.",503);

 const origin=trustedOrigin(req);if(!origin||!allowedBillingOrigin(origin,c))return error("Invalid request origin.",403);
 let stage="auth";
 const fail=(at:string,status:number,provider?:{code?:unknown;param?:unknown;type?:unknown;message?:unknown},expiresIn?:number)=>{const safe=(v:unknown)=>typeof v==="string"&&/^[a-zA-Z0-9_\[\].-]{1,80}$/.test(v)?v:undefined;const m=typeof provider?.message==="string"?provider.message.toLowerCase():"";const category=/expires_at|expiration|expire.{0,12}time|30 minutes/.test(m)?"expiry":/success_url|cancel_url|redirect|url/.test(m)?"redirect":/tax/.test(m)?"tax":/payment method/.test(m)?"payment_method":/price|line item|currency/.test(m)?"price":/customer/.test(m)?"customer":/idempotenc/.test(m)?"idempotency":/sandbox|test mode|account|activation/.test(m)?"account":"other";console.warn("[STYLEMUSE_CHECKOUT]",JSON.stringify({stage:at,status,code:safe(provider?.code),param:safe(provider?.param),type:safe(provider?.type),category,...(Number.isFinite(expiresIn)?{expiresIn}: {}),...(process.env.VERCEL_ENV==="preview"&&process.env.STYLEMUSE_CHECKOUT_SMOKE==="1"?{taxReason:/automatic.tax.{0,80}(enable|required|true)|enable.{0,40}automatic.tax/.test(m)?"automatic_tax_required":/tax.behavior|tax behavior/.test(m)?"price_tax_behavior":/tax.code|tax code/.test(m)?"product_tax_code":/tax registration|registrations/.test(m)?"tax_registration":/head.office|business address/.test(m)?"head_office":/customer.{0,30}address|address.{0,30}customer/.test(m)?"customer_address":/managed.payments/.test(m)?"managed_payments":/tax.{0,30}(inclusive|exclusive)|inclusive.{0,30}tax|exclusive.{0,30}tax/.test(m)?"tax_inclusive_exclusive":/tax.{0,50}(not supported|not available|not allowed)|not supported.{0,50}tax/.test(m)?"tax_unsupported":/tax.{0,50}(disabled|not enabled)/.test(m)?"tax_disabled":"unclassified",diagnosticWords:(m.match(/[a-z_]+/g)||[]).filter(w=>["tax","tax_behavior","automatic_tax","enabled","disabled","enable","inclusive","exclusive","unspecified","required","cannot","must","only","not","supported","price","prices","product","products","customer","address","billing","shipping","registration","registrations","managed","payments","managed_payments","account","country","jurisdiction","test","mode","sandbox","configured","configure","settings","default","behavior","collect","collection","code","tax_code","calculation","calculate","invalid","incompatible","session","checkout","subscription","tax_rates","rate","rates","active","automatic","update","set","provide","specify","missing","using","used","for","with","on","to","the","a","an","and","or","is","are","be","of","in"].includes(w)).slice(0,80).join(" ")}:{})}));};
 try{
 const user=await verifiedUser(req);
 if(!user)return NextResponse.redirect(origin+"/account",303);
 const requested=req.headers.get("content-type")?.includes("form")?(await req.formData()).get("plan"):null;
 if(requested!==null&&requested!=="starter"&&requested!=="premium")return error("Unknown plan.",400);
 const plan=requested==="starter"?"starter":"premium",price=plan==="starter"?c.starterPrice:c.price;
 stage="subscription_lookup";const subs=await subscriptions(user.id);
 if(subs.some((s:any)=>["active","trialing","past_due","unpaid","incomplete","paused"].includes(s.status)))return NextResponse.redirect(origin+"/account",303);
 const headers=stripeHeaders(c);
 // The live launch must use the approved EUR monthly tax-inclusive price.
 stage="price_check";{const p=await fetch("https://api.stripe.com/v1/prices/"+encodeURIComponent(price),{headers,cache:"no-store"});const d=await p.json();if(!p.ok||d.livemode!==c.live||d.active!==true||d.currency!=="eur"||d.unit_amount!==(plan==="starter"?199:799)||d.recurring?.interval!=="month"||d.recurring?.interval_count!==1||(c.live&&d.tax_behavior!=="inclusive"))return error("Approved launch price is not configured.",503);}
 stage="customer_link";const customer=await ensureBillingCustomer(user);
 // Reuse an existing hosted session rather than opening another concurrent subscription.
 stage="pending_checkout";const open=await fetch("https://api.stripe.com/v1/checkout/sessions?"+new URLSearchParams({customer,status:"open",limit:"100"}),{headers,cache:"no-store"});
 if(!open.ok){fail(stage,open.status);return error("Could not check pending checkout.",502);}
 const sessions=await open.json();
 const pending=(Array.isArray(sessions.data)?sessions.data:[]).find((s:any)=>s.livemode===c.live&&s.mode==="subscription"&&s.client_reference_id===user.id&&typeof s.url==="string"&&s.url.startsWith("https://checkout.stripe.com/"));
 if(pending){if((pending.metadata?.stylemuse_plan||"premium")!==plan)return error("Finish or let your earlier checkout expire before selecting another plan.",409);return NextResponse.redirect(pending.url,303);}
 stage="checkout_lease";const lease=await checkoutLease(user.id,origin);
 // Stripe minimum expiry is 30 minutes. Reuse an idempotency key for all concurrent requests.
 if(lease.expires-Math.floor(Date.now()/1000)<1800)return error("An earlier checkout is still reserved. Try again after it expires.",409);
 const body=new URLSearchParams({mode:"subscription",customer,client_reference_id:user.id,"metadata[stylemuse_plan]":plan,"subscription_data[metadata][stylemuse_user_id]":user.id,"line_items[0][price]":price,"line_items[0][quantity]":"1",success_url:lease.origin+"/account?checkout=success",cancel_url:lease.origin+"/pricing",expires_at:String(lease.expires)});
 // Explicitly opt out for standard sandbox: account defaults may otherwise enable Managed Payments.
 body.set("managed_payments[enabled]",c.managed?"true":"false");
 stage="stripe_session_create";const response=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{...headers,"Content-Type":"application/x-www-form-urlencoded","Idempotency-Key":"stylemuse-"+c.environment+"-"+lease.id},body,cache:"no-store"});
 const session=await response.json();
 if(!response.ok||session.livemode!==c.live||typeof session.url!=="string"||!session.url.startsWith("https://checkout.stripe.com/")){fail(stage,response.status,session.error,lease.expires-Math.floor(Date.now()/1000));return error("Could not start checkout.",502);}
 return NextResponse.redirect(session.url,303);
 }catch{fail(stage,502);return error("Checkout temporarily unavailable.",502);}
}
