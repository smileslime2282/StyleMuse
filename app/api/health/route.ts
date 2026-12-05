import {NextResponse} from "next/server";
import {billingConfig} from "../../lib/billing-config";
export const dynamic="force-dynamic";
export async function GET(){
 if(process.env.VERCEL_ENV!=="preview")return new NextResponse(null,{status:404});
 const sb=process.env.SUPABASE_URL,anon=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY,role=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const stripe=process.env.STRIPE_SECRET_KEY,price=process.env.STRIPE_PRICE_ID,openai=process.env.OPENAI_API_KEY;
 async function check(url:string|undefined,headers:Record<string,string>,verify?:(x:any)=>boolean){
  if(!url)return false;
  try{const r=await fetch(url,{headers,cache:"no-store",signal:AbortSignal.timeout(8000)});return r.ok&&(!verify||verify(await r.json()));}catch{return false;}
 }
 const starterPrice=billingConfig()?.starterPrice;
 const [auth,quota,checkout,analysis,image,gallery,billing,portal,starterCheckout]=await Promise.all([
 check(sb&&anon?sb+"/auth/v1/settings":undefined,{apikey:anon||""}),
 check(sb&&role?sb+"/rest/v1/sm_usage?select=environment&limit=0":undefined,{apikey:role||"",Authorization:"Bearer "+(role||"")}),
 check(stripe?.startsWith("sk_test_")&&price?"https://api.stripe.com/v1/prices/"+encodeURIComponent(price):undefined,{Authorization:"Bearer "+(stripe||"")},d=>d.active===true&&d.livemode===false&&d.currency==="eur"&&d.unit_amount===799&&d.recurring?.interval==="month"),
 check(openai?"https://api.openai.com/v1/models/"+encodeURIComponent(process.env.OPENAI_MODEL||"gpt-4.1-mini"):undefined,{Authorization:"Bearer "+(openai||"")}),
 check(openai?"https://api.openai.com/v1/models/"+encodeURIComponent(process.env.OPENAI_IMAGE_MODEL||"gpt-image-2"):undefined,{Authorization:"Bearer "+(openai||"")}),
 check(sb&&role?sb+"/rest/v1/sm_looks?select=id&limit=0":undefined,{apikey:role||"",Authorization:"Bearer "+(role||"")}),
 check(sb&&role?sb+"/rest/v1/sm_billing_customer?select=customer_id&limit=0":undefined,{apikey:role||"",Authorization:"Bearer "+(role||"")}),
 check(stripe?.startsWith("sk_test_")?"https://api.stripe.com/v1/billing_portal/configurations/bpc_1Uj5V393G5IAnBrz1vvjozyW":undefined,{Authorization:"Bearer "+(stripe||"")},d=>d.active===true&&d.livemode===false&&d.features?.subscription_cancel?.enabled===true),
 check(stripe?.startsWith("sk_test_")&&starterPrice?"https://api.stripe.com/v1/prices/"+encodeURIComponent(starterPrice):undefined,{Authorization:"Bearer "+(stripe||"")},d=>d.active===true&&d.livemode===false&&d.currency==="eur"&&d.unit_amount===200&&d.recurring?.interval==="month")
 ]);
 return NextResponse.json({auth,quota,checkout,analysis,image,gallery,billing,portal,starterCheckout,liveBilling:false},{headers:{"Cache-Control":"no-store"}});
}
