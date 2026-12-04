import {NextRequest,NextResponse} from "next/server";
import {trustedOrigin,verifiedUser,subscriptions,error,ensureBillingCustomer,checkoutLease,stripeTestKey} from "../../lib/access";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 const key=stripeTestKey(),price=process.env.STRIPE_PRICE_ID;
 if(!key||!price)return error("Test checkout unavailable.",503);
 const origin=trustedOrigin(req);if(!origin)return error("Invalid request origin.",403);
 try{
 const user=await verifiedUser(req);
 if(!user)return NextResponse.redirect(origin+"/account",303);
 const subs=await subscriptions(user.id);
 if(subs.some((s:any)=>["active","trialing","past_due","unpaid","incomplete","paused"].includes(s.status)))return NextResponse.redirect(origin+"/account",303);
 const customer=await ensureBillingCustomer(user);
 const headers={Authorization:"Bearer "+key};
 // Reuse an existing hosted session rather than opening another concurrent subscription.
 const open=await fetch("https://api.stripe.com/v1/checkout/sessions?"+new URLSearchParams({customer,status:"open",limit:"100"}),{headers,cache:"no-store"});
 if(!open.ok)return error("Could not check pending checkout.",502);
 const sessions=await open.json();
 const pending=(Array.isArray(sessions.data)?sessions.data:[]).find((s:any)=>s.livemode===false&&s.mode==="subscription"&&s.client_reference_id===user.id&&typeof s.url==="string"&&s.url.startsWith("https://checkout.stripe.com/"));
 if(pending)return NextResponse.redirect(pending.url,303);
 const lease=await checkoutLease(user.id,origin);
 // Stripe minimum expiry is 30 minutes. Reuse an idempotency key for all concurrent requests.
 if(lease.expires-Math.floor(Date.now()/1000)<1800)return error("An earlier test checkout is still reserved. Try again after it expires.",409);
 const body=new URLSearchParams({mode:"subscription",customer,client_reference_id:user.id,"subscription_data[metadata][stylemuse_user_id]":user.id,"line_items[0][price]":price,"line_items[0][quantity]":"1",success_url:lease.origin+"/account?checkout=success",cancel_url:lease.origin+"/pricing",expires_at:String(lease.expires)});
 const response=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{...headers,"Content-Type":"application/x-www-form-urlencoded","Idempotency-Key":"stylemuse-test-"+lease.id},body,cache:"no-store"});
 const session=await response.json();
 if(!response.ok||session.livemode!==false||typeof session.url!=="string"||!session.url.startsWith("https://checkout.stripe.com/"))return error("Could not start test checkout.",502);
 return NextResponse.redirect(session.url,303);
 }catch{return error("Checkout temporarily unavailable.",502);}
}
