import "server-only";
import {headers,cookies} from "next/headers";
import type {Tier} from "./paddle-tiers";
export function paddlePageConfig(){
 const environment=process.env.PADDLE_ENVIRONMENT,token=process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
 if(environment!=="sandbox")throw Error("PADDLE_ENVIRONMENT must explicitly be sandbox. Live billing is disabled.");
 if(!token?.startsWith("test_"))throw Error("A sandbox client-side token is required.");
 if(process.env.VERCEL_ENV!=="preview")throw Error("Paddle checkout is available only in the protected Preview environment.");
 const price=(id:string|undefined)=>/^pri_[a-z0-9]+$/i.test(id||"")?id!:"";
 const tiers:Tier[]=[
 {name:"Starter",description:"Your first step toward a signature look.",features:["1 AI hairstyle analysis per month","1 realistic AI preview per month","3 AI stylist messages per month"],priceId:{month:price(process.env.PADDLE_STARTER_MONTH_PRICE_ID),year:price(process.env.PADDLE_STARTER_YEAR_PRICE_ID)}},
 {name:"Pro",description:"More freedom to explore your personal style.",features:["30 AI hairstyle analyses per month","8 realistic AI previews per month","100 AI stylist messages per month","Private cloud gallery"],priceId:{month:price(process.env.PADDLE_PRO_MONTH_PRICE_ID),year:price(process.env.PADDLE_PRO_YEAR_PRICE_ID)}},
 {name:"Advanced",description:"An expanded studio for frequent styling.",features:["Advanced plan benefits pending confirmation"],priceId:{month:price(process.env.PADDLE_ADVANCED_MONTH_PRICE_ID),year:price(process.env.PADDLE_ADVANCED_YEAR_PRICE_ID)}}
 ];
 // Never let two different plans or periods silently reuse a price.
 const ids=tiers.flatMap(t=>Object.values(t.priceId)).filter(Boolean);
 if(new Set(ids).size!==ids.length)throw Error("Duplicate Paddle price IDs.");
 return {environment,token,tiers} as const;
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
