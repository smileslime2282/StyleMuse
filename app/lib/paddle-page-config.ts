import "server-only";
import {headers,cookies} from "next/headers";
import type {Tier} from "./paddle-tiers";
import {planByName,planFeatures} from "./plan-catalog";
import {paddleRuntime} from "./paddle-environment";
async function verifiedPrice(id:string,name:Tier["name"],period:"month"|"year",key:string,base:string){
 if(!id)return "";
 try{
 const r=await fetch(base+"/prices/"+encodeURIComponent(id),{headers:{Authorization:"Bearer "+key},cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(!r.ok)return "";
 const p=(await r.json()).data;
 return p?.id===id&&p.status==="active"&&p.unit_price?.currency_code==="EUR"&&p.unit_price?.amount===String(planByName(name)[period])&&p.billing_cycle?.interval===period&&p.billing_cycle?.frequency===1&&p.tax_mode==="internal"&&p.quantity?.minimum===1&&p.quantity?.maximum===1&&!p.trial_period?id:"";
 }catch{return "";}
}
export async function paddlePageConfig(){
 const c=paddleRuntime();if(!c)throw Error("Paddle configuration unavailable.");
 const environment=c.mode,token=c.token;
 const price=(id:string|undefined)=>/^pri_[a-z0-9]+$/i.test(id||"")?id!:"";
 const tiers:Tier[]=[
 {name:"Starter",description:"Your first step toward a signature look.",features:planFeatures("Starter"),priceId:{month:price(c.prices.STARTER.month),year:price(c.prices.STARTER.year)}},
 {name:"Pro",description:"More freedom to explore your personal style.",features:planFeatures("Pro"),priceId:{month:price(c.prices.PRO.month),year:price(c.prices.PRO.year)}},
 {name:"Advanced",description:"An expanded studio for frequent styling.",features:planFeatures("Advanced"),priceId:{month:price(c.prices.ADVANCED.month),year:price(c.prices.ADVANCED.year)}}
 ];
 // Never let two different plans or periods silently reuse a price.
 const ids=tiers.flatMap(t=>Object.values(t.priceId)).filter(Boolean);
 if(new Set(ids).size!==ids.length)throw Error("Duplicate Paddle price IDs.");
 const key=c.key;
 const verified=await Promise.all(tiers.map(async tier=>{
 const [month,year]=await Promise.all([verifiedPrice(tier.priceId.month,tier.name,"month",key,c.base),verifiedPrice(tier.priceId.year,tier.name,"year",key,c.base)]);
 return {...tier,priceId:{month,year}};
 }));
 if(environment==="production"&&verified.some(t=>!t.priceId.month||!t.priceId.year))throw Error("The live catalog is incomplete.");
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
 }catch{/* Client may recover a valid session before requesting checkout. */}
 return {countryCode,email};
}
