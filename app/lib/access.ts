import "server-only";
import {NextRequest,NextResponse} from "next/server";
export const noStore={"Cache-Control":"no-store"};
export function error(message:string,status:number){return NextResponse.json({error:message},{status,headers:noStore});}
export function trustedOrigin(req:NextRequest){
 const allowed=[process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL].filter(Boolean).map(h=>"https://"+h);
 if(process.env.VERCEL_ENV==="production")allowed.push("https://getstylemuse.app","https://www.getstylemuse.app");
 const origin=req.headers.get("origin");
 return origin&&allowed.includes(origin)?origin:null;
}
export async function verifiedUser(req:NextRequest){
 const token=req.cookies.get("sm_session")?.value;
 const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY;
 if(!token||!url||!key)return null;
 const res=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:"Bearer "+token},cache:"no-store"});
 if(!res.ok)return null;
 const u=await res.json();
 return typeof u.id==="string"&&/^[a-f0-9-]{36}$/i.test(u.id)&&typeof u.email==="string"&&u.email_confirmed_at?{id:u.id as string,email:u.email as string}:null;
}
export async function subscriptions(userId:string){
 const key=process.env.STRIPE_SECRET_KEY,price=process.env.STRIPE_PRICE_ID;
 if(process.env.VERCEL_ENV!=="preview"||!key?.startsWith("sk_test_")||!price)return [];
 const query=new URLSearchParams({query:"metadata['stylemuse_user_id']:'"+userId+"'",limit:"100"});
 const res=await fetch("https://api.stripe.com/v1/subscriptions/search?"+query,{headers:{Authorization:"Bearer "+key},cache:"no-store"});
 if(!res.ok)throw Error("Subscription check unavailable");
 const data=await res.json();
 return (Array.isArray(data.data)?data.data:[]).filter((s:any)=>s.livemode===false&&s.metadata?.stylemuse_user_id===userId&&s.items?.data?.some((i:any)=>i.price?.id===price));
}
export async function isPremium(userId:string){return (await subscriptions(userId)).some((s:any)=>s.status==="active");}
export const limits={analysis:[5,30,100],image:[1,8,20],chat:[10,100,200]} as const;
export async function reserve(req:NextRequest,feature:keyof typeof limits):Promise<NextResponse|null>{
 try{
 if(!trustedOrigin(req))return error("Invalid request origin.",403);
 const user=await verifiedUser(req);
 if(!user)return error("Please sign in with a verified email first.",401);
 const premium=await isPremium(user.id);
 const env=process.env.VERCEL_ENV==="preview"?"preview":"production";
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return error("AI access is not configured.",503);
 const limit=limits[feature];
 const res=await fetch(url+"/rest/v1/rpc/sm_reserve_usage",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({p_env:env,p_user:user.id,p_feature:feature,p_limit:limit[premium?1:0],p_global_limit:limit[2]}),cache:"no-store"});
 if(!res.ok)return error("AI access is temporarily unavailable.",503);
 if(await res.json()!==true)return error("Usage limit reached. Try again after the limit resets, or explore Premium.",429);
 return null;
 }catch{return error("AI access is temporarily unavailable.",503);}
}
