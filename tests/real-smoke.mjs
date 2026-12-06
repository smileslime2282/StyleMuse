// Opt-in, preview-only end-to-end smoke. Run explicitly after next build.
// Uses one synthetic account, one AI analysis, one AI preview, and Stripe test data only.
import {spawn} from "node:child_process";
import {randomUUID,randomBytes} from "node:crypto";
import assert from "node:assert/strict";
import {setTimeout as delay} from "node:timers/promises";
if(process.env.STYLEMUSE_REAL_SMOKE!=="1"||process.env.VERCEL_ENV!=="preview"||!process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")||process.env.STYLEMUSE_TEST_MANAGED_PAYMENTS==="true"||!process.env.VERCEL_URL?.endsWith(".vercel.app"))throw Error("Real smoke is only permitted in explicitly enabled standard Stripe sandbox preview");
const sb=process.env.SUPABASE_URL,role=process.env.SUPABASE_SERVICE_ROLE_KEY,anon=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY,price=process.env.STRIPE_PRICE_ID;
if(!sb||!role||!anon||!price||!process.env.OPENAI_API_KEY)throw Error("Preview services not configured");
const origin="https://"+process.env.VERCEL_URL,base="http://127.0.0.1:3199",email="stylemuse-qa-"+randomUUID()+"@example.com",password=randomBytes(32).toString("base64url");
const authHeaders={apikey:role,Authorization:"Bearer "+role,"Content-Type":"application/json"};
const stripeHeaders={Authorization:"Bearer "+process.env.STRIPE_SECRET_KEY,"Content-Type":"application/x-www-form-urlencoded"};
let userId="",customer="",session="",subscription="",look="",cookie="";
const cleanups=[];
const checkoutOnly=process.env.STYLEMUSE_CHECKOUT_SMOKE==="1";
let checkoutFailed=false;
const log=(s)=>console.log("[STYLEMUSE_REAL_SMOKE] "+s);
async function checked(r,label,expected=[200,201]){
 if(!expected.includes(r.status))throw Error(label+" HTTP "+r.status);
 return r;
}
async function stripe(path,method="GET",fields){
 const r=await fetch("https://api.stripe.com/v1/"+path,{method,headers:stripeHeaders,...(fields?{body:new URLSearchParams(fields)}:{}),signal:AbortSignal.timeout(25000)});
 return (await checked(r,"Stripe "+method+" "+path.split("/")[0])).json();
}
async function app(path,options={}){
 return fetch(base+path,{redirect:"manual",...options,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...options.headers},signal:AbortSignal.timeout(145000)});
}
async function post(path,data){
 return app(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
}
function getCookie(r){return r.headers.getSetCookie().map(x=>x.split(";")[0]).join("; ");}
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3199"],{env:process.env,stdio:["ignore","ignore","pipe"]});
// Only relay explicitly sanitized checkout diagnostics, never raw provider responses or tokens.
let stderrBuffer="";server.stderr.on("data",chunk=>{stderrBuffer+=String(chunk);const lines=stderrBuffer.split("\n");stderrBuffer=lines.pop()||"";for(const line of lines){const match=line.match(/\[STYLEMUSE_CHECKOUT\]\s*(\{[^\n]*\})/);if(match)try{const x=JSON.parse(match[1]);if(/^[a-z_]+$/.test(x.stage)&&Number.isInteger(x.status)){const safe=v=>typeof v==="string"&&/^[a-zA-Z0-9_\[\].-]{1,80}$/.test(v)?v:undefined;log("Checkout diagnostic "+JSON.stringify({stage:x.stage,status:x.status,code:safe(x.code),param:safe(x.param),type:safe(x.type),category:safe(x.category),expiresIn:Number.isFinite(x.expiresIn)?x.expiresIn:undefined,taxReason:safe(x.taxReason),diagnosticWords:typeof x.diagnosticWords==="string"&&/^[a-z_ ]{0,800}$/.test(x.diagnosticWords)?x.diagnosticWords:undefined}));}}catch{}}if(stderrBuffer.length>4000)stderrBuffer="";});
try{
 let ready=false;
 for(let i=0;i<30;i++){try{if((await app("/api/account")).status===200){ready=true;break;}}catch{}await delay(1000);}
 assert.ok(ready,"Local production build did not start");
 const health=await (await checked(await app("/api/health"),"Provider health")).json();
 for(const k of ["auth","quota","checkout","analysis","image","gallery","billing","portal","starterCheckout"])assert.equal(health[k],true,"Provider "+k);
 assert.equal(health.liveBilling,false);log("PASS all actual service health checks; live billing disabled");
 assert.equal((await app("/api/looks")).status,401);
 const created=await (await checked(await fetch(sb+"/auth/v1/admin/users",{method:"POST",headers:authHeaders,body:JSON.stringify({email,password,email_confirm:true,user_metadata:{qa:"stylemuse-real-smoke"}})}),"Create isolated test user")).json();
 userId=created.id;assert.match(userId,/^[a-f0-9-]{36}$/i);
 const login=await checked(await post("/api/account",{action:"login",email,password}),"Real login");cookie=getCookie(login);assert.ok(cookie.includes("sm_session="));assert.ok(login.headers.getSetCookie().every(x=>x.includes("HttpOnly")&&x.includes("Secure")));
 const account=await (await checked(await app("/api/account"),"Read account")).json();assert.equal(account.user.id,userId);
 log("PASS actual verified Supabase account and secure application login");
 const init=await (await checked(await app("/api/usage"),"Read allowance")).json();assert.equal(init.premium,false);assert.equal(init.plan,"none");assert.equal(init.usage.find(x=>x.feature==="image").remaining,0);
 // Original, non-identifying synthetic illustration, not a real person's photograph.
 const sharp=(await import("sharp")).default;
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800"><rect width="640" height="800" fill="#eee7e2"/><path d="M92 543Q52 230 158 115Q320 -20 470 115Q570 218 550 557L479 601L158 601Z" fill="#382922"/><path d="M90 800Q104 656 267 620L267 540H373V620Q536 656 550 800" fill="#a16f81"/><ellipse cx="320" cy="362" rx="157" ry="210" fill="#e1ae94"/><path d="M154 290Q158 108 319 109Q495 109 486 307Q397 211 289 174Q235 267 154 290Z" fill="#382922"/><path d="M223 340Q248 325 274 340M366 340Q392 325 417 340" stroke="#382922" stroke-width="8" fill="none" stroke-linecap="round"/><ellipse cx="251" cy="365" rx="10" ry="13" fill="#372b29"/><ellipse cx="389" cy="365" rx="10" ry="13" fill="#372b29"/><path d="M320 371L306 426Q320 436 335 427" stroke="#b57f69" stroke-width="5" fill="none"/><path d="M276 474Q320 500 364 474" stroke="#ad6869" stroke-width="8" fill="none" stroke-linecap="round"/></svg>';
 const photo=await sharp(Buffer.from(svg)).jpeg({quality:82}).toBuffer();
 const fd=(style)=>{const f=new FormData();f.set("photo",new Blob([photo],{type:"image/jpeg"}),"synthetic.jpg");f.set("consent","yes");f.set("language","en");f.set("profile",JSON.stringify({texture:"Wavy",density:"Medium",face:"Not sure",length:"Long",time:"10 minutes",vibe:"Natural and effortless"}));if(style)f.set("hairstyle",style);return f;};
 assert.equal((await app("/api/analyze",{method:"POST",body:fd()})).status,402);
 const checkout=await app("/api/checkout",{method:"POST",body:new URLSearchParams({plan:"starter"})});if(checkout.status!==303){checkoutFailed=true;log("FAIL hosted Sandbox Checkout HTTP "+checkout.status+"; continue isolated API subscription to verify AI independently");}else{assert.match(checkout.headers.get("location"),/^https:\/\/checkout.stripe.com\//);const repeat=await checked(await app("/api/checkout",{method:"POST",body:new URLSearchParams({plan:"starter"})}),"Repeated Sandbox Checkout",[303]);assert.equal(repeat.headers.get("location"),checkout.headers.get("location"));}
 const map=await (await checked(await fetch(sb+"/rest/v1/sm_billing_customer?"+new URLSearchParams({environment:"eq.preview",user_id:"eq."+userId,select:"customer_id"}),{headers:authHeaders}),"Read isolated billing mapping")).json();
 customer=map[0].customer_id;assert.match(customer,/^cus_/);
 if(!checkoutFailed){const open=await stripe("checkout/sessions?"+new URLSearchParams({customer,status:"open",limit:"10"}));assert.equal(open.data.length,1);session=open.data[0].id;assert.equal(open.data[0].livemode,false);assert.equal(open.data[0].amount_total,199);assert.equal(open.data[0].currency,"eur");log("PASS actual Stripe Sandbox hosted checkout at EUR 1.99 and duplicate protection");await stripe("checkout/sessions/"+session+"/expire","POST");session="";}
 // A separate Stripe API test subscription exercises entitlement without making a real charge.
 const starterPrice=process.env.STRIPE_STARTER_PRICE_ID||"price_1UjhsH93G5IAnBrzUGVGoPJJ";
 const payment=await stripe("payment_methods/pm_card_visa/attach","POST",{customer});
 const sub=await stripe("subscriptions","POST",{customer,"items[0][price]":starterPrice,default_payment_method:payment.id,payment_behavior:"error_if_incomplete","metadata[stylemuse_user_id]":userId});
 subscription=sub.id;assert.equal(sub.livemode,false);assert.equal(sub.status,"active");
 const starter=await (await checked(await app("/api/usage"),"Verified Starter allowance")).json();assert.equal(starter.plan,"starter");assert.equal(starter.premium,false);assert.deepEqual(starter.usage.map(x=>x.limit),[1,1,3]);
 if(checkoutOnly){assert.equal(sub.items.data[0].price.unit_amount,199);log("PASS actual Starter subscription at EUR 1.99 and entitlement; skipping AI calls");
 const changed=await stripe("subscriptions/"+subscription,"POST",{"items[0][id]":sub.items.data[0].id,"items[0][price]":price,proration_behavior:"none"});assert.equal(changed.status,"active");assert.equal((await (await checked(await app("/api/usage"),"Premium allowance")).json()).plan,"premium");log("PASS actual upgrade entitlement");
 await stripe("subscriptions/"+subscription,"DELETE");subscription="";assert.equal((await (await checked(await app("/api/usage"),"Cancelled subscription allowance")).json()).plan,"none");log("PASS cancellation removes entitlement; no AI charge");
 }else{
 const analysis=await (await checked(await app("/api/analyze",{method:"POST",body:fd()}),"Real AI analysis")).json();assert.equal(typeof analysis.hairstyle,"string");assert.ok(analysis.hairstyle.length>0);log("PASS actual AI analysis of synthetic illustration");
 const preview=await (await checked(await app("/api/try-on",{method:"POST",body:fd(analysis.hairstyle)}),"Real AI preview")).json();assert.match(preview.image,/^data:image\/jpeg;base64,/);const imageBytes=Buffer.from(preview.image.split(",")[1],"base64");assert.ok(imageBytes.length>1000);const generatedMetadata=await sharp(imageBytes).metadata();assert.equal(generatedMetadata.format,"jpeg");assert.equal(generatedMetadata.width,1024);assert.equal(generatedMetadata.height,1536);log("PASS actual AI image generation and 1024x1536 portrait output");
 assert.equal((await app("/api/try-on",{method:"POST",body:fd(analysis.hairstyle)})).status,429);log("PASS real database quota enforcement without second image charge");
 const changed=await stripe("subscriptions/"+subscription,"POST",{"items[0][id]":sub.items.data[0].id,"items[0][price]":price,proration_behavior:"none"});assert.equal(changed.status,"active");
 const premium=await (await checked(await app("/api/usage"),"Verified Premium allowance")).json();assert.equal(premium.premium,true);assert.equal(premium.usage.find(x=>x.feature==="image").limit,8);
 log("PASS actual sandbox subscription and Premium entitlement");
 const jpeg=await sharp(imageBytes).resize({width:600,height:600,fit:"inside",withoutEnlargement:true}).jpeg({quality:70}).toBuffer();
 const saved=await (await checked(await post("/api/looks",{name:"Synthetic QA look",image:"data:image/jpeg;base64,"+jpeg.toString("base64")}),"Private gallery upload")).json();look=saved.id;
 const gallery=await (await checked(await app("/api/looks"),"Private gallery list")).json();assert.ok(gallery.looks.some(x=>x.id===look));
 assert.equal((await app("/api/looks?id="+look)).status,200);
 const unauth=await fetch(base+"/api/looks?id="+look,{headers:{Origin:origin}});assert.equal(unauth.status,401);
 const exported=await (await checked(await app("/api/account/export"),"Account export")).json();assert.equal(exported.account.id,userId);log("PASS actual private cloud image upload, read, anonymous denial and export");
 const portal=await checked(await app("/api/portal",{method:"POST"}),"Sandbox customer portal",[303]);assert.match(portal.headers.get("location"),/^https:\/\/billing.stripe.com\//);
 log("PASS actual Stripe Sandbox billing portal");
 const remove=await checked(await app("/api/looks?id="+look,{method:"DELETE"}),"Delete test look");look="";assert.equal(remove.status,200);
 log("PASS actual gallery deletion");
 }
}finally{
 // Only resources made for this isolated test are cleaned up.
 if(look&&cookie)try{await checked(await app("/api/looks?id="+look,{method:"DELETE"}),"QA look cleanup");}catch{cleanups.push("test look");}
 if(userId&&!customer)try{const m=await (await checked(await fetch(sb+"/rest/v1/sm_billing_customer?"+new URLSearchParams({environment:"eq.preview",user_id:"eq."+userId,select:"customer_id"}),{headers:authHeaders}),"QA billing lookup")).json();customer=m[0]?.customer_id||"";}catch{}
 if(subscription)try{await stripe("subscriptions/"+subscription,"DELETE");}catch{cleanups.push("test subscription");}
 if(customer)try{const s=await stripe("checkout/sessions?"+new URLSearchParams({customer,status:"open",limit:"100"}));for(const row of s.data)await stripe("checkout/sessions/"+row.id+"/expire","POST");await stripe("customers/"+customer,"DELETE");}catch{cleanups.push("test customer or checkout");}
 if(userId)try{await checked(await fetch(sb+"/auth/v1/admin/users/"+userId,{method:"DELETE",headers:authHeaders}),"QA user cleanup",[200,204]);}catch{cleanups.push("test user");}
 server.kill();
 if(cleanups.length)throw Error("QA cleanup needs review: "+cleanups.join(", "));
 log("PASS isolated test resources cleaned up (usage counters reflect the test)");
}

if(checkoutFailed)throw Error("Hosted Sandbox Checkout failed; release gate remains closed even if independent AI tests passed.");
