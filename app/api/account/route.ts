import {NextRequest,NextResponse} from "next/server";
import {trustedOrigin,verifiedUser,noStore} from "../../lib/access";
export const dynamic="force-dynamic";
const cookie="sm_session";
function config(){return {url:process.env.SUPABASE_URL,key:process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY};}
export async function GET(req:NextRequest){
 try{return NextResponse.json({user:await verifiedUser(req)},{headers:noStore});}catch{return NextResponse.json({error:"Account service unavailable."},{status:503,headers:noStore});}
}
export async function POST(req:NextRequest){
 const {url,key}=config();
 if(!url||!key)return NextResponse.json({error:"Account service unavailable."},{status:503});
 const origin=trustedOrigin(req);
 if(!origin)return NextResponse.json({error:"Invalid origin."},{status:403});
 try{
 if(Number(req.headers.get("content-length")||0)>10000)return NextResponse.json({error:"Invalid request."},{status:400});
 const {action,email,password}=await req.json();
 if(action==="logout"){const token=req.cookies.get(cookie)?.value;if(token)await fetch(url+"/auth/v1/logout",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+token}}).catch(()=>{});const out=NextResponse.json({ok:true},{headers:noStore});out.cookies.delete(cookie);return out;}
 if(!["signup","login"].includes(action)||typeof email!=="string"||email.length>254||typeof password!=="string"||password.length<8||password.length>128)return NextResponse.json({error:"Enter a valid email and password of at least 8 characters."},{status:400});
 const r=await fetch(url+"/auth/v1/"+(action==="signup"?"signup":"token?grant_type=password"),{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({email:email.trim().toLowerCase(),password}),cache:"no-store"});
 const d=await r.json();
 if(!r.ok)return NextResponse.json({error:"Authentication failed. Check your credentials or try again later."},{status:400});
 const out=NextResponse.json({ok:true,confirmation:!d.access_token},{headers:noStore});
 if(d.access_token)out.cookies.set(cookie,d.access_token,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:Math.min(d.expires_in||3600,3600)});
 return out;
 }catch{return NextResponse.json({error:"Account service unavailable."},{status:503});}
}
