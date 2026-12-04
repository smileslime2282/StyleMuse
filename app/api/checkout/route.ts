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
  const body = new URLSearchParams({mode:"subscription","line_items[0][price]":price,"line_items[0][quantity]":"1",success_url:origin+"/pricing?test=complete",cancel_url:origin+"/pricing?test=cancelled"});
  try {
    const response = await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/x-www-form-urlencoded"},body,cache:"no-store"});
    const session = await response.json();
    if(!response.ok || typeof session.url !== "string" || !session.url.startsWith("https://checkout.stripe.com/")) return NextResponse.json({error:"Could not start test checkout."},{status:502});
    return NextResponse.redirect(session.url,303);
  } catch {return NextResponse.json({error:"Checkout temporarily unavailable."},{status:502});}
}
