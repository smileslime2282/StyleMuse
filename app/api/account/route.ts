import {NextRequest,NextResponse} from "next/server";
export const dynamic="force-dynamic";
const cookie="sm_session";
function config(){return {url:process.env.SUPABASE_URL,key:process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY};}
export async function GET(req:NextRequest){
 const {url,key}=config(), token=req.cookies.get(cookie)?.value;
 if(!url||!key||!token)return NextResponse.json({user:null});
 const r=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:"Bearer "+token},cache:"no-store"});
 if(!r.ok)return NextResponse.json({user:null});
 const u=await r.json();return NextResponse.json({user:{id:u.id,email:u.email}},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(req:NextRequest){
 const {url,key}=config();
 if(!url||!key)return NextResponse.json({error:"Account service unavailable."},{status:503});
 if(req.headers.get("origin")!=="https://"+process.env.VERCEL_URL)return NextResponse.json({error:"Invalid origin."},{status:403});
 try{
 const {action,email,password}=await req.json();
 if(action==="logout"){const out=NextResponse.json({ok:true});out.cookies.delete(cookie);return out;}
 if(!["signup","login"].includes(action)||typeof email!=="string"||email.length>254||typeof password!=="string"||password.length<8||password.length>128)return NextResponse.json({error:"Enter a valid email and password of at least 8 characters."},{status:400});
 const r=await fetch(url+"/auth/v1/"+(action==="signup"?"signup":"token?grant_type=password"),{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({email,password}),cache:"no-store"});
 const d=await r.json();
 if(!r.ok)return NextResponse.json({error:"Authentication failed. Check your credentials or try again later."},{status:400});
 const out=NextResponse.json({ok:true,confirmation:!d.access_token});
 if(d.access_token)out.cookies.set(cookie,d.access_token,{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:Math.min(d.expires_in||3600,3600)});
 return out;
 }catch{return NextResponse.json({error:"Account service unavailable."},{status:503});}
}
