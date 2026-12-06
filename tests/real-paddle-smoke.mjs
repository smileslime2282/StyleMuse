// Explicit sandbox smoke: prepare and cancel one unpaid transaction. No real money, emails, AI or subscriptions.
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {randomUUID,randomBytes,createHmac} from "node:crypto";
import {setTimeout as delay} from "node:timers/promises";
if(process.env.STYLEMUSE_PADDLE_SMOKE!=="1"||process.env.VERCEL_ENV!=="preview"||process.env.PADDLE_ENVIRONMENT!=="sandbox"||!process.env.PADDLE_API_KEY?.includes("_sdbx")||!process.env.VERCEL_URL?.endsWith(".vercel.app"))throw Error("Explicit sandbox smoke only");
const sb=process.env.SUPABASE_URL,role=process.env.SUPABASE_SERVICE_ROLE_KEY,secret=process.env.PADDLE_WEBHOOK_SECRET;
if(!sb||!role||!secret)throw Error("Sandbox services unavailable");
const origin="https://"+process.env.VERCEL_URL,base="http://127.0.0.1:3197",email="stylemuse-paddle-qa-"+randomUUID()+"@example.com",password=randomBytes(30).toString("base64url");
const headers={apikey:role,Authorization:"Bearer "+role,"Content-Type":"application/json"};
const ph={Authorization:"Bearer "+process.env.PADDLE_API_KEY,"Content-Type":"application/json"};
let userId="",customer="",transaction="",cookie="",eventId="";
const log=x=>console.log("[STYLEMUSE_PADDLE_SMOKE] "+x);
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3197"],{env:process.env,stdio:["ignore","ignore","pipe"]});
let buffer="";server.stderr.on("data",chunk=>{buffer+=String(chunk);const lines=buffer.split("\n");buffer=lines.pop()||"";for(const line of lines){const match=line.match(/\[PADDLE_SANDBOX\]\s*(\{[^\n]*\})/);if(match)try{const d=JSON.parse(match[1]);if(Number.isInteger(d.status)&&/^[a-z0-9_]{1,80}$/.test(d.code))log("Provider status "+d.status+" "+d.code);}catch{}}if(buffer.length>2000)buffer="";});
async function checked(r,label,expected=[200,201]){if(!expected.includes(r.status)){let code="";try{const d=await r.json();if(typeof d.error==="string"&&/^Paddle checkout: [a-z0-9_]+\.$/.test(d.error))code=" "+d.error;}catch{}throw Error(label+" HTTP "+r.status+code);}return r;}
const app=(path,options={})=>fetch(base+path,{redirect:"manual",...options,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...options.headers},signal:AbortSignal.timeout(25000)});
const post=(path,data)=>app(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
const api=(path,method="GET",body)=>fetch("https://sandbox-api.paddle.com"+path,{method,headers:ph,...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)});
try{
 let ready=false;for(let i=0;i<30;i++){try{if((await app("/api/account")).status===200){ready=true;break;}}catch{}await delay(1000);}
 assert.ok(ready,"Next server unavailable");
 const catalog=await (await checked(await app("/api/paddle/catalog"),"Catalog")).json();for(const t of Object.values(catalog.prices))assert.deepEqual(t,{month:true,year:true});log("PASS six actual sandbox catalog prices");
 assert.equal((await app("/api/paddle/checkout")).status,401);
 const u=await (await checked(await fetch(sb+"/auth/v1/admin/users",{method:"POST",headers,body:JSON.stringify({email,password,email_confirm:true,user_metadata:{qa:"stylemuse-paddle-smoke"}})}),"Create isolated account")).json();
 userId=u.id;assert.match(userId,/^[a-f0-9-]{36}$/i);
 const login=await checked(await post("/api/account",{action:"login",email,password}),"Verified login");cookie=login.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");
 assert.equal((await (await checked(await app("/api/usage"),"Unpaid allowance")).json()).plan,"none");
 const checkout=await (await checked(await post("/api/paddle/checkout",{priceId:process.env.PADDLE_STARTER_MONTH_PRICE_ID}),"Actual Paddle transaction")).json();transaction=checkout.transactionId;assert.match(transaction,/^txn_/);
 const d=(await (await checked(await api("/transactions/"+transaction),"Read actual transaction")).json()).data;
 customer=d.customer_id;assert.match(customer,/^ctm_/);assert.equal(d.collection_mode,"automatic");assert.equal(d.items[0].price.id,process.env.PADDLE_STARTER_MONTH_PRICE_ID);assert.equal(d.items[0].quantity,1);assert.ok(["draft","ready"].includes(d.status));assert.match(d.checkout.url,/^https:\/\//);log("PASS actual server-created sandbox checkout, exact Starter price and linked customer");
 assert.equal((await (await checked(await post("/api/paddle/checkout",{priceId:process.env.PADDLE_STARTER_MONTH_PRICE_ID}),"Repeated checkout")).json()).transactionId,transaction);
 assert.equal((await post("/api/paddle/checkout",{priceId:process.env.PADDLE_PRO_MONTH_PRICE_ID})).status,409);log("PASS actual duplicate and different-plan guard");
 eventId="evt_"+randomBytes(13).toString("hex");const raw=JSON.stringify({event_id:eventId,event_type:"transaction.canceled",occurred_at:new Date().toISOString(),data:{id:"txn_"+randomBytes(13).toString("hex")}});
 const ts=String(Math.floor(Date.now()/1000)),signature=createHmac("sha256",secret).update(ts+":"+raw).digest("hex");const webhook=sig=>app("/api/paddle/webhook",{method:"POST",headers:{"Paddle-Signature":sig,"Content-Type":"application/json"},body:raw});
 assert.equal((await webhook("ts="+ts+";h1="+"0".repeat(64))).status,401);
 assert.equal((await webhook("ts="+ts+";h1="+signature)).status,200);
 assert.equal((await webhook("ts="+ts+";h1="+signature)).status,200);
 const receipts=await (await checked(await fetch(sb+"/rest/v1/sm_paddle_preview_events?event_id=eq."+eventId,{headers}),"Read synthetic receipt")).json();assert.equal(receipts.length,1);log("PASS actual DB signed synthetic receipt, invalid signature denial and replay dedupe (not provider delivery)");
 await checked(await post("/api/paddle/checkout",{action:"cancel"}),"Cancel unpaid transaction");
 assert.equal((await (await checked(await api("/transactions/"+transaction),"Check canceled transaction")).json()).data.status,"canceled");transaction="";log("PASS actual unpaid sandbox checkout cancellation; no payment was attempted");
}finally{
 try{
 if(transaction)await api("/transactions/"+transaction,"PATCH",{status:"canceled"}).catch(()=>{});
 if(userId&&!customer){try{const rows=await (await fetch(sb+"/rest/v1/sm_paddle_preview_customer?user_id=eq."+userId,{headers})).json();customer=rows[0]?.customer_id||"";}catch{}}
 if(customer){const a=await api("/customers/"+customer,"PATCH",{status:"archived"});if(!a.ok)log("WARN synthetic Paddle customer archive HTTP "+a.status);}
 if(eventId)await fetch(sb+"/rest/v1/sm_paddle_preview_events?event_id=eq."+eventId,{method:"DELETE",headers});
 if(userId){const a=await fetch(sb+"/auth/v1/admin/users/"+userId,{method:"DELETE",headers});if(!a.ok)log("WARN synthetic account cleanup HTTP "+a.status);}
 }finally{server.kill();}
 log("Sandbox smoke cleanup finished; no real charge or AI requests.");
}
