import {NextRequest,NextResponse} from "next/server";
import {paddleSelected,paddleFulfillmentEnabled} from "../../lib/paddle-billing";
import {isPublicPrelaunch} from "../../lib/public-release";
import {verifiedUser,subscriptions,membership,limits,planLimit,noStore,error} from "../../lib/access";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 try{
 const user=await verifiedUser(req);if(!user)return error("Sign in first.",401);
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return error("Usage unavailable.",503);
 const env=process.env.VERCEL_ENV==="preview"?"preview":"production";
 const [subs,response]=await Promise.all([subscriptions(user.id),fetch(url+"/rest/v1/rpc/sm_read_usage",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({p_env:env,p_user:user.id}),cache:"no-store"})]);
 if(!response.ok)return error("Usage unavailable.",503);
 const rows=await response.json();
 if(!Array.isArray(rows))return error("Usage unavailable.",503);
 const plan=membership(subs),premium=plan==="premium"||plan==="advanced";
 const active=subs.find((s:any)=>s.status==="active");
 const canManage=subs.length>0;
 const usage=Object.entries(limits).map(([feature,values])=>{const used=Number(rows.find((x:any)=>x.feature===feature)?.used||0),limit=planLimit(feature as keyof typeof limits,plan);return {feature,used,limit,remaining:Math.max(0,limit-used)};});
 const now=new Date(),reset=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1));
 return NextResponse.json({plan,premium,usage,reset:reset.toISOString(),canManage,cancelScheduled:active?.cancel_at_period_end===true||Boolean(active?.cancel_at),billingProvider:paddleSelected()?"paddle":"stripe",fulfillmentEnabled:!isPublicPrelaunch()&&(paddleSelected()?paddleFulfillmentEnabled():true),billingMode:process.env.VERCEL_ENV==="preview"?"sandbox":"production"},{headers:noStore});
 }catch{return error("Usage unavailable.",503);}
}
