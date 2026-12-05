import {NextRequest,NextResponse} from "next/server";
import {verifiedUser,trustedOrigin,noStore,error} from "../../../lib/access";
export const dynamic="force-dynamic";
async function context(req:NextRequest){
 const user=await verifiedUser(req);if(!user)return {failure:error("Sign in first.",401)} as const;
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return {failure:error("Privacy service unavailable.",503)} as const;
 const env=process.env.VERCEL_ENV==="preview"?"preview":"production";
 return {user,url,env,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"}} as const;
}
export async function GET(req:NextRequest){
 try{const c=await context(req);if("failure" in c)return c.failure!;
 const r=await fetch(c.url+"/rest/v1/sm_privacy_requests?"+new URLSearchParams({environment:"eq."+c.env,user_id:"eq."+c.user.id,select:"status,requested_at,updated_at",limit:"1"}),{headers:c.headers,cache:"no-store"});
 if(!r.ok)return error("Privacy service unavailable.",503);
 const rows=await r.json();return NextResponse.json({request:rows[0]||null},{headers:noStore});
 }catch{return error("Privacy service unavailable.",503);}
}
export async function POST(req:NextRequest){
 if(!trustedOrigin(req))return error("Invalid request origin.",403);
 try{const c=await context(req);if("failure" in c)return c.failure!;
 if(Number(req.headers.get("content-length")||0)>1000)return error("Invalid request.",400);
 const d=await req.json();if(!["request","withdraw"].includes(d.action)||d.confirm!==true)return error("Explicit confirmation required.",400);
 const r=await fetch(c.url+"/rest/v1/rpc/sm_privacy_request",{method:"POST",headers:c.headers,body:JSON.stringify({p_env:c.env,p_user:c.user.id,p_action:d.action}),cache:"no-store"});
 if(!r.ok)return error("Could not save your privacy request.",503);
 const rows=await r.json();return NextResponse.json({request:rows[0]||null},{headers:noStore});
 }catch{return error("Privacy service unavailable.",503);}
}
