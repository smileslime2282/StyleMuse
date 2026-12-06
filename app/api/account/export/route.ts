import {NextRequest,NextResponse} from "next/server";
import {verifiedUser,noStore,error} from "../../../lib/access";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 try{
 const user=await verifiedUser(req);if(!user)return error("Sign in first.",401);
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return error("Export unavailable.",503);
 const env=process.env.VERCEL_ENV==="preview"?"preview":"production";
 const headers={apikey:key,Authorization:"Bearer "+key};
 const [usage,looks]=await Promise.all([
 fetch(url+"/rest/v1/sm_usage?"+new URLSearchParams({environment:"eq."+env,subject:"eq."+user.id,select:"feature,period,used",order:"period.desc",limit:"1000"}),{headers,cache:"no-store"}),
 fetch(url+"/rest/v1/sm_looks?"+new URLSearchParams({environment:"eq."+env,user_id:"eq."+user.id,select:"id,name,created_at",limit:"10"}),{headers,cache:"no-store"})
 ]);
 if(!usage.ok||!looks.ok)return error("Export temporarily unavailable.",503);
 return NextResponse.json({exportedAt:new Date().toISOString(),environment:env,account:{id:user.id,email:user.email},usage:await usage.json(),savedLooks:await looks.json(),note:"Download each image separately from My gallery. Browser-only images and payment-provider records are not included."},{headers:{...noStore,"Content-Disposition":"attachment; filename=stylemuse-account.json"}});
 }catch{return error("Export temporarily unavailable.",503);}
}
