import {NextRequest,NextResponse} from "next/server";
import {verifiedUser,noStore,error} from "../../lib/access";
import {isOwner} from "../../lib/owner-access";
import {aiBudget} from "../../lib/budget";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 try{
 if(process.env.STYLEMUSE_ADMIN_ENABLED!=="true"||!process.env.STYLEMUSE_ADMIN_USER_ID)return error("Not found.",404);
 const user=await verifiedUser(req);if(!user)return error("Sign in first.",401);
 if(!isOwner(user.id))return error("Not found.",404);
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return error("Summary unavailable.",503);
 const environment=process.env.VERCEL_ENV==="preview"?"preview":"production";
 const response=await fetch(url+"/rest/v1/rpc/sm_owner_summary",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({p_env:environment}),cache:"no-store",signal:AbortSignal.timeout(6000)});
 if(!response.ok)return error("Summary unavailable.",503);
 const summary=await response.json();if(!summary||!Array.isArray(summary.usage))return error("Summary unavailable.",503);
 const number=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0?v:null;
 const usage=["analysis","image","chat"].map(feature=>{const row=summary.usage.find((x:any)=>x.feature===feature);return {feature,today:number(row?.today),month:number(row?.month)};});
 return NextResponse.json({environment,usage,limits:aiBudget(),activeAiUsersThisMonth:number(summary.activeAiUsersThisMonth),pendingPrivacyRequests:number(summary.pendingPrivacyRequests),linkedOpenSandboxCheckouts:number(summary.linkedOpenSandboxCheckouts),sandboxCompletionReceipts:number(summary.sandboxCompletionReceipts)},{headers:noStore});
 }catch{return error("Summary unavailable.",503);}
}
