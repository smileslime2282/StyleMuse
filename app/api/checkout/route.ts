import {NextRequest,NextResponse} from "next/server";
import {trustedOrigin,verifiedUser,subscriptions,error} from "../../lib/access";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 const key=process.env.STRIPE_SECRET_KEY,price=process.env.STRIPE_PRICE_ID;
 if(process.env.VERCEL_ENV!=="preview"||!key?.startsWith("sk_test_")||!price)return error("Test checkout unavailable.",503);
 const origin=trustedOrigin(req);if(!origin)return error("Invalid request origin.",403);
 try{
 const user=await verifiedUser(req);
 if(!user)return NextResponse.redirect(origin+"/account",303);
 const subs=await subscriptions(user.id);
 if(subs.some((s:any)=>["active","trialing","past_due","unpaid","incomplete","paused"].includes(s.status)))return NextResponse.redirect(origin+"/account",303);
 const body=new URLSearchParams({mode:"subscription",client_reference_id:user.id,customer_email:user.email,"subscription_data[metadata][stylemuse_user_id]":user.id,"line_items[0][price]":price,"line_items[0][quantity]":"1",success_url:origin+"/account",cancel_url:origin+"/pricing",expires_at:String(Math.floor(Date.now()/3600000)*3600+7200)});
 // This endpoint deliberately uses standard sandbox Checkout; live Managed Payments is not enabled.
 const response=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/x-www-form-urlencoded","Idempotency-Key":"sm-test-"+user.id+"-"+price+"-"+new URL(origin).hostname+"-"+Math.floor(Date.now()/3600000)},body,cache:"no-store"});
 const session=await response.json();
 if(!response.ok||typeof session.url!=="string"||!session.url.startsWith("https://checkout.stripe.com/"))return error("Could not start test checkout.",502);
 return NextResponse.redirect(session.url,303);
 }catch{return error("Checkout temporarily unavailable.",502);}
}
