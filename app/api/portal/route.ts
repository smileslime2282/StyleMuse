import {NextRequest,NextResponse} from "next/server";
import {trustedOrigin,verifiedUser,subscriptions,error} from "../../lib/access";
export async function POST(req:NextRequest){
 try{
 const origin=trustedOrigin(req), key=process.env.STRIPE_SECRET_KEY;
 if(!origin)return error("Invalid request origin.",403);
 if(process.env.VERCEL_ENV!=="preview"||!key?.startsWith("sk_test_"))return error("Test portal unavailable.",503);
 const user=await verifiedUser(req);
 if(!user)return NextResponse.redirect(origin+"/account",303);
 const subs=await subscriptions(user.id);
 const eligible=subs.filter((s:any)=>typeof s.customer==="string"&&s.customer.startsWith("cus_")).sort((a:any,b:any)=>Number(["active","past_due","unpaid","trialing"].includes(b.status))-Number(["active","past_due","unpaid","trialing"].includes(a.status))||b.created-a.created);
 const customer=eligible[0]?.customer;
 if(!customer)return NextResponse.redirect(origin+"/pricing",303);
 const res=await fetch("https://api.stripe.com/v1/billing_portal/sessions",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({customer,configuration:"bpc_1Uj5V393G5IAnBrz1vvjozyW",return_url:origin+"/account"}),cache:"no-store"});
 const data=await res.json();
 if(!res.ok||typeof data.url!=="string"||!data.url.startsWith("https://billing.stripe.com/"))return error("Test billing portal unavailable.",503);
 return NextResponse.redirect(data.url,303);
 }catch{return error("Test billing portal unavailable.",503);}
}
