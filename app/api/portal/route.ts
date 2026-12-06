import {NextRequest,NextResponse} from "next/server";
import {trustedOrigin,verifiedUser,subscriptions,error} from "../../lib/access";
import {paddleSelected,paddlePortal,PaddleFlowError} from "../../lib/paddle-billing";
import {billingConfig,allowedBillingOrigin} from "../../lib/billing-config";
import {paddleRuntime} from "../../lib/paddle-environment";
export async function POST(req:NextRequest){
 try{
 const origin=trustedOrigin(req);
 if(paddleSelected()){
 if(!origin||paddleRuntime()?.mode==="production"&&!["https://getstylemuse.app","https://www.getstylemuse.app"].includes(origin))return error("Invalid request origin.",403);
 const u=await verifiedUser(req);if(!u)return NextResponse.redirect(origin+"/account",303);
 try{return NextResponse.redirect(await paddlePortal(u),303);}catch(e){return error(e instanceof PaddleFlowError?e.message:"Paddle portal unavailable.",503);}
 }
 const c=billingConfig();
 if(!c)return error("Billing is not enabled.",503);
 if(!origin||!allowedBillingOrigin(origin,c))return error("Invalid request origin.",403);
 const user=await verifiedUser(req);
 if(!user)return NextResponse.redirect(origin+"/account",303);
 const subs=await subscriptions(user.id);
 if(c.managed){if(!subs.length)return NextResponse.redirect(origin+"/pricing",303);return NextResponse.redirect("https://link.com/",303);}
 const key=c.key;
 const eligible=subs.filter((s:any)=>typeof s.customer==="string"&&s.customer.startsWith("cus_")).sort((a:any,b:any)=>Number(["active","past_due","unpaid","trialing"].includes(b.status))-Number(["active","past_due","unpaid","trialing"].includes(a.status))||b.created-a.created);
 const customer=eligible[0]?.customer;
 if(!customer)return NextResponse.redirect(origin+"/pricing",303);
 const res=await fetch("https://api.stripe.com/v1/billing_portal/sessions",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({customer,configuration:c.portal||"",return_url:origin+"/account"}),cache:"no-store"});
 const data=await res.json();
 if(!res.ok||typeof data.url!=="string"||!data.url.startsWith("https://billing.stripe.com/"))return error("Test billing portal unavailable.",503);
 return NextResponse.redirect(data.url,303);
 }catch{return error("Test billing portal unavailable.",503);}
}
