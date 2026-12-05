// Explicit preview-only Auth smoke, no real email delivery and no AI or payment calls.
import {spawn} from "node:child_process";
import {randomUUID,randomBytes} from "node:crypto";
import {setTimeout as delay} from "node:timers/promises";
import assert from "node:assert/strict";
if(process.env.STYLEMUSE_AUTH_SMOKE!=="1"||process.env.VERCEL_ENV!=="preview"||!process.env.VERCEL_URL?.endsWith(".vercel.app"))throw Error("Auth smoke requires explicit preview opt-in");
const sb=process.env.SUPABASE_URL,role=process.env.SUPABASE_SERVICE_ROLE_KEY,anon=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY;
if(!sb||!role||!anon)throw Error("Auth service unavailable");
const origin="https://"+process.env.VERCEL_URL,base="http://127.0.0.1:3198";
const headers={apikey:role,Authorization:"Bearer "+role,"Content-Type":"application/json"};
const publicHeaders={apikey:anon,"Content-Type":"application/json"};
const email="stylemuse-auth-qa-"+randomUUID()+"@example.com",password=randomBytes(30).toString("base64url"),newPassword=randomBytes(30).toString("base64url");
let id="",cookie="";
const log=x=>console.log("[STYLEMUSE_AUTH_SMOKE] "+x);
async function checked(response,label,expected=[200,201]){
 if(!expected.includes(response.status))throw Error(label+" HTTP "+response.status);return response;
}
async function auth(path,method="POST",body,admin=false){return fetch(sb+"/auth/v1/"+path,{method,headers:admin?headers:publicHeaders,...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000),redirect:"manual"});}
async function app(path,options={}){return fetch(base+path,{redirect:"manual",...options,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...options.headers},signal:AbortSignal.timeout(25000)});}
async function submit(data){return app("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});}
function getCookie(r){return r.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");}
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3198"],{env:process.env,stdio:"ignore"});
try{
 let ready=false;
 for(let i=0;i<30;i++){try{if((await app("/api/account")).status===200){ready=true;break;}}catch{}await delay(1000);}
 assert.ok(ready,"Preview build startup");
 const signup=await (await checked(await auth("admin/generate_link","POST",{type:"signup",email,password,redirect_to:origin+"/account"},true),"Generate isolated signup link")).json();
 id=signup.id||signup.user?.id;assert.match(id,/^[a-f0-9-]{36}$/i);
 assert.ok(signup.hashed_token||signup.properties?.hashed_token,"Signup hash present");
 const denied=await submit({action:"login",email,password});assert.equal(denied.status,400);
 const verified=await (await checked(await auth("verify","POST",{type:"signup",token_hash:signup.hashed_token||signup.properties?.hashed_token}),"Verify signup token")).json();
 assert.ok(verified.access_token);assert.equal(verified.user.id,id);assert.ok(verified.user.email_confirmed_at);log("PASS actual signup confirmation token; unverified login denied");
 const login=await checked(await submit({action:"login",email,password}),"Verified application login");cookie=getCookie(login);assert.ok(cookie.includes("sm_session="));assert.equal((await (await checked(await app("/api/account"),"Account read")).json()).user.id,id);
 const refresh=await checked(await submit({action:"refresh"}),"Session refresh");cookie=getCookie(refresh);assert.ok(cookie.includes("sm_refresh="));log("PASS actual login and session refresh");
 const recovery=await (await checked(await auth("admin/generate_link","POST",{type:"recovery",email,redirect_to:origin+"/account/reset"},true),"Generate isolated recovery link")).json();
 const recoverSession=await (await checked(await auth("verify","POST",{type:"recovery",token_hash:recovery.hashed_token||recovery.properties?.hashed_token}),"Verify recovery token")).json();
 assert.ok(recoverSession.access_token);assert.equal(recoverSession.user.id,id);
 const reset=await checked(await submit({action:"resetPassword",password:newPassword,token:recoverSession.access_token}),"Application password reset");assert.ok(reset.headers.getSetCookie().every(x=>x.includes("Max-Age=0")));
 cookie="";assert.equal((await submit({action:"login",email,password})).status,400);
 const relogin=await checked(await submit({action:"login",email,password:newPassword}),"Login with changed password");cookie=getCookie(relogin);assert.equal((await (await checked(await app("/api/account"),"Read account after reset")).json()).user.id,id);
 log("PASS actual recovery token, password change, rejection of old password and new login");
 const logout=await checked(await submit({action:"logout"}),"Logout");assert.ok(logout.headers.getSetCookie().every(x=>x.includes("Max-Age=0")));cookie="";assert.equal((await (await app("/api/account")).json()).user,null);log("PASS logout");
 // GenerateLink does not send an email; delivery and redirect allowlist still need configuration.
 log("Email delivery and browser redirect are NOT tested by this script.");
}finally{
 try{if(id)await checked(await auth("admin/users/"+id,"DELETE",undefined,true),"Delete isolated Auth QA user",[200,204]);}
 finally{server.kill();}
 log("PASS isolated Auth QA account removed");
}
