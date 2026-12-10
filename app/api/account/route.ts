import {NextRequest,NextResponse} from "next/server";
import {trustedOrigin,verifiedUser,noStore} from "../../lib/access";
import {isPublicPrelaunch} from "../../lib/public-release";
export const dynamic="force-dynamic";
const cookie="sm_session",refreshCookie="sm_refresh";
function config(){return {url:process.env.SUPABASE_URL,key:process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY};}
function session(d:any){
 const out=NextResponse.json({ok:true,confirmation:!d.access_token},{headers:noStore});
 const options={httpOnly:true,secure:true,sameSite:"lax" as const,path:"/"};
 if(typeof d.access_token==="string"&&typeof d.refresh_token==="string"){
 out.cookies.set(cookie,d.access_token,{...options,maxAge:Math.min(d.expires_in||3600,3600)});
 out.cookies.set(refreshCookie,d.refresh_token,{...options,maxAge:60*60*24*30});
 }
 return out;
}
function clear(out:NextResponse){for(const name of [cookie,refreshCookie])out.cookies.set(name,"",{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:0});return out;}
export async function GET(req:NextRequest){
 try{return NextResponse.json({user:await verifiedUser(req)},{headers:noStore});}catch{return NextResponse.json({error:"Account service unavailable."},{status:503,headers:noStore});}
}
export async function POST(req:NextRequest){
 const {url,key}=config(),origin=trustedOrigin(req);
 const reply=(error:string,status:number)=>NextResponse.json({error},{status,headers:noStore});
 if(!url||!key)return reply("Account service unavailable.",503);
 if(!origin)return reply("Invalid origin.",403);
 try{
 if(Number(req.headers.get("content-length")||0)>10000)return reply("Invalid request.",400);
 const {action,email,password,token:recoveryToken}=await req.json();
 if(action==="signup"&&isPublicPrelaunch())return reply("New account registration is not yet available.",503);
 if(action==="recover"){
 if(typeof email!=="string"||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))return reply("Enter a valid email address.",400);
 const r=await fetch(url+"/auth/v1/recover?redirect_to="+encodeURIComponent(origin+"/account/reset"),{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({email:email.trim().toLowerCase()}),cache:"no-store"});
 if(r.status===429)return reply("Too many requests. Try again later.",429);
 if(r.status>=500)return reply("Password recovery temporarily unavailable.",503);
 return NextResponse.json({ok:true},{headers:noStore});
 }
 if(action==="resetPassword"){
 if(typeof recoveryToken!=="string"||recoveryToken.length>8000||typeof password!=="string"||password.length<8||password.length>128)return reply("Invalid recovery link or password.",400);
 const headers={apikey:key,Authorization:"Bearer "+recoveryToken,"Content-Type":"application/json"};
 const r=await fetch(url+"/auth/v1/user",{method:"PUT",headers,body:JSON.stringify({password}),cache:"no-store"});
 if(!r.ok)return reply("This recovery link is invalid or expired, or your password does not meet the requirements.",400);
 await fetch(url+"/auth/v1/logout?scope=global",{method:"POST",headers}).catch(()=>{});
 return clear(NextResponse.json({ok:true},{headers:noStore}));
 }
 if(action==="logout"){
 const token=req.cookies.get(cookie)?.value;
 if(token)await fetch(url+"/auth/v1/logout?scope=local",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+token}}).catch(()=>{});
 return clear(NextResponse.json({ok:true},{headers:noStore}));
 }
 if(action==="refresh"){
 const refresh_token=req.cookies.get(refreshCookie)?.value;
 if(!refresh_token)return reply("Sign in first.",401);
 const r=await fetch(url+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({refresh_token}),cache:"no-store"});
 if(!r.ok){const out=reply("Sign in again.",r.status>=500?503:401);return r.status>=500?out:clear(out);}
 return session(await r.json());
 }
 if(!["signup","login"].includes(action)||typeof email!=="string"||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||typeof password!=="string"||password.length<8||password.length>128)return reply("Enter a valid email and password of at least 8 characters.",400);
 const path=action==="signup"?"signup?redirect_to="+encodeURIComponent(origin+"/account"):"token?grant_type=password";
 const r=await fetch(url+"/auth/v1/"+path,{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({email:email.trim().toLowerCase(),password}),cache:"no-store"});
 const d=await r.json();
 if(!r.ok)return reply(r.status===429?"Too many attempts. Please try again later.":"Authentication failed. Check your credentials or email confirmation.",r.status===429?429:400);
 return session(d);
 }catch{return reply("Account service unavailable.",503);}
}
