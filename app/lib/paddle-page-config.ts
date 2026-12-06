import "server-only";
import {headers,cookies} from "next/headers";
import type {Tier} from "./paddle-tiers";
// Owner-approved EUR catalog amounts in minor units. Never used to render prices.
const approvedAmounts={Starter:{month:"199",year:"1990"},Pro:{month:"799",year:"7990"},Advanced:{month:"1499",year:"8499"}} as const;
async function verifiedPrice(id:string,name:Tier["name"],period:"month"|"year",key:string){
 if(!id)return "";
 try{
 const r=await fetch("https://sandbox-api.paddle.com/prices/"+encodeURIComponent(id),{headers:{Authorization:"Bearer "+key},cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(!r.ok)return "";
 const p=(await r.json()).data;
 return p?.id===id&&p.status==="active"&&p.unit_price?.currency_code==="EUR"&&p.unit_price?.amount===approvedAmounts[name][period]&&p.billing_cycle?.interval===period&&p.billing_cycle?.frequency===1&&p.tax_mode==="internal"&&p.quantity?.minimum===1&&p.quantity?.maximum===1&&!p.trial_period?id:"";
 }catch{return "";}
}
export async function paddlePageConfig(){
 const environment=process.env.PADDLE_ENVIRONMENT,token=process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
 if(environment!=="sandbox")throw Error("PADDLE_ENVIRONMENT must explicitly be sandbox. Live billing is disabled.");
 if(!token?.startsWith("test_"))throw Error("A sandbox client-side token is required.");
 if(process.env.VERCEL_ENV!=="preview")throw Error("Paddle checkout is available only in the protected Preview environment.");
 const price=(id:string|undefined)=>/^pri_[a-z0-9]+$/i.test(id||"")?id!:"";
 const tiers:Tier[]=[
 {name:"Starter",description:"Your first step toward a signature look.",features:["1 AI hairstyle analysis per month","1 realistic AI preview per month","3 AI stylist messages per month"],priceId:{month:price(process.env.PADDLE_STARTER_MONTH_PRICE_ID),year:price(process.env.PADDLE_STARTER_YEAR_PRICE_ID)}},
 {name:"Pro",description:"More freedom to explore your personal style.",features:["30 AI hairstyle analyses per month","8 realistic AI previews per month","100 AI stylist messages per month","Private cloud gallery"],priceId:{month:price(process.env.PADDLE_PRO_MONTH_PRICE_ID),year:price(process.env.PADDLE_PRO_YEAR_PRICE_ID)}},
 {name:"Advanced",description:"An expanded studio for frequent styling.",features:["40 AI hairstyle analyses per month","10 realistic AI previews per month","120 AI stylist messages per month","Private cloud gallery"],priceId:{month:price(process.env.PADDLE_ADVANCED_MONTH_PRICE_ID),year:price(process.env.PADDLE_ADVANCED_YEAR_PRICE_ID)}}
 ];
 // Never let two different plans or periods silently reuse a price.
 const ids=tiers.flatMap(t=>Object.values(t.priceId)).filter(Boolean);
 if(new Set(ids).size!==ids.length)throw Error("Duplicate Paddle price IDs.");
 const key=process.env.PADDLE_API_KEY;
 if(!key?.includes("_sdbx"))throw Error("Sandbox catalog verification key required.");
 const verified=await Promise.all(tiers.map(async tier=>{
 const [month,year]=await Promise.all([verifiedPrice(tier.priceId.month,tier.name,"month",key),verifiedPrice(tier.priceId.year,tier.name,"year",key)]);
 return {...tier,priceId:{month,year}};
 }));
 return {environment,token,tiers:verified} as const;
}
export async function paddleVisitor(){
 const country=(await headers()).get("x-vercel-ip-country")?.toUpperCase();
 const countryCode=country&&/^[A-Z]{2}$/.test(country)&&!["XX","ZZ","EU","UK","AP"].includes(country)?country:undefined;
 const token=(await cookies()).get("sm_session")?.value;
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY;
 let email:string|undefined;
 if(token&&url&&key)try{
 const r=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(4000)});
 if(r.ok){const u=await r.json();if(u.email_confirmed_at&&typeof u.email==="string")email=u.email;}
 }catch{/* Guest checkout remains available in sandbox. */}
 return {countryCode,email};
}
