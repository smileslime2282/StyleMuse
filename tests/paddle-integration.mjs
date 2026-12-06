import test from "node:test";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {createHmac} from "node:crypto";
const base="http://127.0.0.1:3101",origin="https://stylemuse-test.vercel.app";
const req=(path,options={})=>fetch(base+path,{redirect:"manual",...options,headers:{Origin:origin,...options.headers}});
const post=(path,data,cookie)=>req(path,{method:"POST",headers:{"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(data)});
const get=(path,cookie)=>req(path,{headers:cookie?{Cookie:cookie}:{}});
const mode=v=>writeFileSync(process.env.PADDLE_QA_SCENARIO_FILE,v);
const ck=r=>r.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");
const body=async(r,status)=>{assert.equal(r.status,status,await r.clone().text());return r.json();};
test("isolated Paddle owned checkout, six prices, duplicate lock, paid period, refund and cancellation",async()=>{
 mode("draft");
 const catalog=await body(await get("/api/paddle/catalog"),200);
 assert.equal(catalog.environment,"sandbox");assert.equal(catalog.fulfillmentEnabled,true);
 for(const t of Object.values(catalog.prices))assert.deepEqual(t,{month:true,year:true});
 assert.equal((await get("/api/paddle/checkout")).status,401);
 assert.equal((await post("/api/paddle/checkout",{priceId:process.env.PADDLE_STARTER_MONTH_PRICE_ID})).status,401);
 const login=await post("/api/account",{action:"login",email:"free@example.invalid",password:"test-password"});assert.equal(login.status,200);const cookie=ck(login);
 const other=ck(await post("/api/account",{action:"login",email:"starter@example.invalid",password:"test-password"}));
 assert.equal((await body(await get("/api/usage",cookie),200)).plan,"none");
 assert.equal((await post("/api/paddle/checkout",{priceId:"pri_invalid"},cookie)).status,400);
 const price=process.env.PADDLE_STARTER_MONTH_PRICE_ID,advanced=process.env.PADDLE_ADVANCED_YEAR_PRICE_ID;
 const first=await body(await post("/api/paddle/checkout",{priceId:price},cookie),200);
 assert.match(first.transactionId,/^txn_[a-z0-9]{26}$/);
 assert.deepEqual(await body(await post("/api/paddle/checkout",{priceId:price},cookie),200),first);
 assert.equal((await post("/api/paddle/checkout",{priceId:advanced},cookie)).status,409);
 assert.equal((await body(await get("/api/paddle/checkout",other),200)).pending,false);
 assert.equal((await post("/api/paddle/checkout",{action:"cancel"},cookie)).status,200);
 const next=await body(await post("/api/paddle/checkout",{priceId:advanced},cookie),200);assert.notEqual(next.transactionId,first.transactionId);
 assert.equal((await body(await get("/api/usage",cookie),200)).plan,"none");
 mode("paid");const paid=await body(await get("/api/usage",cookie),200);assert.equal(paid.plan,"advanced");assert.equal(paid.premium,true);assert.deepEqual(paid.usage.map(x=>x.limit),[40,10,120]);
 assert.equal((await body(await get("/api/usage",other),200)).plan,"none");
 const portal=await req("/api/portal",{method:"POST",headers:{Cookie:cookie}});assert.equal(portal.status,303);assert.match(portal.headers.get("location"),/^https:\/\/sandbox-customer-portal\.paddle\.com\//);
 assert.equal((await post("/api/paddle/checkout",{priceId:price},cookie)).status,409);
 for(const status of ["refund","chargeback","uncaptured","balance_due","expired"]){mode(status);assert.equal((await body(await get("/api/usage",cookie),200)).plan,"none",status);}
 mode("past_due");assert.equal((await body(await get("/api/usage",cookie),200)).plan,"none");
 mode("canceled");assert.equal((await body(await get("/api/usage",cookie),200)).plan,"none");
 const raw=JSON.stringify({event_id:"evt_"+("0".repeat(26)),event_type:"transaction.completed",occurred_at:new Date().toISOString(),data:{id:next.transactionId}});
 const ts=String(Math.floor(Date.now()/1000)),sig=createHmac("sha256",process.env.PADDLE_WEBHOOK_SECRET).update(ts+":"+raw).digest("hex");
 const webhook=signature=>req("/api/paddle/webhook",{method:"POST",headers:{"paddle-signature":signature,"Content-Type":"application/json"},body:raw});
 assert.equal((await webhook("ts="+ts+";h1="+"0".repeat(64))).status,401);
 assert.equal((await webhook("ts="+ts+";h1="+sig)).status,200);
 assert.equal((await webhook("ts="+ts+";h1="+sig)).status,200);
 assert.equal((await get("/welcome")).status,200);
 for(const [path,title] of [["/terms","Terms of Service"],["/privacy","Privacy Policy"],["/refunds","Refund Policy"],["/contact","Contact &amp; cancellation"]]){
 const r=await get(path);assert.equal(r.status,200);const html=await r.text();assert.ok(html.includes(title));assert.ok(html.includes("getstylemuse@gmail.com"));assert.ok(html.includes("Pre-launch information"));}
 const landing=await (await get("/")).text();for(const path of ["/terms","/privacy","/refunds","/contact"])assert.ok(landing.includes('href="'+path+'"'));

});
