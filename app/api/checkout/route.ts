import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const key = process.env.STRIPE_SECRET_KEY;
  const price = process.env.STRIPE_PRICE_ID;
  if (process.env.VERCEL_ENV !== "preview" || !key?.startsWith("sk_test_") || !price) return NextResponse.json({error:"Test checkout unavailable."},{status:503});
  const host = process.env.VERCEL_URL;
  if (!host || !host.endsWith(".vercel.app")) return NextResponse.json({error:"Preview unavailable."},{status:503});
  const origin = "https://" + host;
  if(req.headers.get("origin") !== origin) return NextResponse.json({error:"Invalid origin."},{status:403});
  const token=req.cookies.get("sm_session")?.value;
  const supabase=process.env.SUPABASE_URL, anon=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY;
  if(!token||!supabase||!anon)return NextResponse.redirect(origin+"/account",303);
  const auth=await fetch(supabase+"/auth/v1/user",{headers:{apikey:anon,Authorization:"Bearer "+token},cache:"no-store"});
  if(!auth.ok)return NextResponse.redirect(origin+"/account",303);
  const user=await auth.json();
  if(!user.id||!user.email)return NextResponse.redirect(origin+"/account",303);
  const body = new URLSearchParams({mode:"subscription",client_reference_id:user.id,customer_email:user.email,"subscription_data[metadata][stylemuse_user_id]":user.id,"line_items[0][price]":price,"line_items[0][quantity]":"1",success_url:origin+"/pricing?test=complete",cancel_url:origin+"/pricing?test=cancelled"});
  try {
    const response = await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/x-www-form-urlencoded"},body,cache:"no-store"});
    const session = await response.json();
    if(!response.ok || typeof session.url !== "string" || !session.url.startsWith("https://checkout.stripe.com/")) return NextResponse.json({error:"Could not start test checkout."},{status:502});
    return NextResponse.redirect(session.url,303);
  } catch {return NextResponse.json({error:"Checkout temporarily unavailable."},{status:502});}
}
