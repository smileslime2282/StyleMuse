// CI-only upstream simulation. Never loaded by Vercel or a normal application start.
"use strict";
if(process.env.STYLEMUSE_TEST_MOCKS!=="1"||process.env.OPENAI_API_KEY!=="sk-test-not-real"||process.env.STRIPE_SECRET_KEY!=="sk_test_mock")throw Error("Mock loader requires isolated test credentials");
const real=globalThis.fetch.bind(globalThis);
const free="00000000-0000-4000-8000-000000000001",premium="00000000-0000-4000-8000-000000000002",starter="00000000-0000-4000-8000-000000000003";
const accounts=new Map([["mock-free",{id:free,email:"free@example.invalid",email_confirmed_at:"2026-12-05T00:00:00Z"}],["mock-premium",{id:premium,email:"premium@example.invalid",email_confirmed_at:"2026-12-05T00:00:00Z"}]]);
accounts.set("mock-starter",{id:starter,email:"starter@example.invalid",email_confirmed_at:"2026-12-05T00:00:00Z"});
const privacyRequests=new Map();
const customers=new Map([[premium,"cus_PremiumQA"],[starter,"cus_StarterQA"]]),usage=new Map(),looks=new Map(),objects=new Map(),pending=new Map();
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json"}});
const list=data=>({object:"list",data,has_more:false});
const jpeg="/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAoACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDoaKKKzPUCiiigAooooAKKKKACiiigAooooA//2Q==";
const sub={id:"sub_PremiumQA",customer:"cus_PremiumQA",livemode:false,status:"active",created:1796428800,metadata:{stylemuse_user_id:premium},items:{data:[{price:{id:"price_mock"}}]}};
const starterSub={...sub,id:"sub_StarterQA",customer:"cus_StarterQA",metadata:{stylemuse_user_id:starter},items:{data:[{price:{id:process.env.STRIPE_STARTER_PRICE_ID||"price_1UjhsH93G5IAnBrzUGVGoPJJ"}}]}};
const userFor=t=>accounts.get(t.replace(/^Bearer /,""));
const getId=(u,k)=>String(u.searchParams.get(k)||"").replace(/^eq\./,"");
globalThis.fetch=async function(input,init){
 const u=new URL(typeof input==="string"?input:input instanceof URL?input.href:input.url);
 if(!["supabase.stylemuse.invalid","api.stripe.com","api.openai.com"].includes(u.hostname))return real(input,init);
 const req=new Request(input,init),method=req.method,path=u.pathname,auth=req.headers.get("authorization")||"";
 const body=async()=>req.json(),form=async()=>new URLSearchParams(await req.text());
 if(u.hostname==="supabase.stylemuse.invalid"){
  if(path==="/auth/v1/settings")return json({external:{email:true}});
  if(path==="/auth/v1/user"&&method==="GET"){const a=userFor(auth);return a?json(a):json({error:"invalid"},401)}
  if(path==="/auth/v1/user"&&method==="PUT")return auth==="Bearer mock-recovery"?json({id:free}):json({error:"invalid"},401);
  if(path==="/auth/v1/signup"){await body();return json({id:free});}
  if(path==="/auth/v1/recover"||path==="/auth/v1/logout")return json({});
  if(path==="/auth/v1/token"){
   const d=await body();
   const token=u.searchParams.get("grant_type")==="refresh_token"?String(d.refresh_token).replace("refresh-",""):d.email==="premium@example.invalid"?"mock-premium":d.email==="free@example.invalid"?"mock-free":d.email==="starter@example.invalid"?"mock-starter":"";
   if(!accounts.has(token))return json({error:"invalid"},400);
   return json({access_token:token,refresh_token:"refresh-"+token,expires_in:3600,user:accounts.get(token)});
  }
  if(auth!=="Bearer mock-service")return json({error:"forbidden"},403);
  if(path==="/rest/v1/rpc/sm_reserve_usage"){
   const d=await body(),key=d.p_user+":"+d.p_feature,used=usage.get(key)||0;
   if(used>=d.p_limit)return json(false);
   usage.set(key,used+1);return json(true);
  }
  if(path==="/rest/v1/rpc/sm_read_usage"){
   const d=await body();
   return json([...usage].filter(([k])=>k.startsWith(d.p_user+":")).map(([k,used])=>({feature:k.split(":")[1],used})));
  }
  if(path==="/rest/v1/sm_usage")return json([]);
  if(path==="/rest/v1/sm_privacy_requests"){const row=privacyRequests.get(getId(u,"user_id"));return json(row?[row]:[]);}
  if(path==="/rest/v1/rpc/sm_privacy_request"){const d=await body(),row=privacyRequests.get(d.p_user);
   if(d.p_action==="request"&&(!row||row.status==="withdrawn"))privacyRequests.set(d.p_user,{status:"pending",requested_at:new Date().toISOString(),updated_at:new Date().toISOString()});
   if(d.p_action==="withdraw"&&row?.status==="pending")privacyRequests.set(d.p_user,{...row,status:"withdrawn",updated_at:new Date().toISOString()});
   return json(privacyRequests.has(d.p_user)?[privacyRequests.get(d.p_user)]:[]);
  }
  if(path==="/rest/v1/sm_billing_customer"){
   if(method==="POST"){const d=await body();customers.set(d.user_id,d.customer_id);return new Response(null,{status:201})}
   const id=customers.get(getId(u,"user_id"));return json(id?[{customer_id:id}]:[]);
  }
  if(path==="/rest/v1/rpc/sm_checkout_lease"){const d=await body();return json([{attempt_id:"00000000-0000-4000-8000-000000000005",origin:d.p_origin,expires_at:new Date(Date.now()+2700000).toISOString()}]);}
  if(path==="/rest/v1/rpc/sm_add_look"){const d=await body();looks.set(d.p_id,{id:d.p_id,user_id:d.p_user,name:d.p_name,created_at:new Date().toISOString()});return json(true);}
  if(path==="/rest/v1/sm_looks"){
   const id=getId(u,"id"),user=getId(u,"user_id");
   if(method==="DELETE"){const l=looks.get(id);if(l?.user_id===user)looks.delete(id);return new Response(null,{status:204});}
   return json([...looks.values()].filter(l=>(!user||l.user_id===user)&&(!id||l.id===id)));
  }
  if(path.startsWith("/storage/v1/object/")){
   const k=path.replace("/storage/v1/object/authenticated/","/storage/v1/object/");
   if(method==="POST"){objects.set(k,await req.arrayBuffer());return json({key:k});}
   if(method==="DELETE"){objects.delete(k);return json({});}
   return objects.has(k)?new Response(objects.get(k),{headers:{"Content-Type":"image/jpeg"}}):json({error:"not found"},404);
  }
 }
 if(u.hostname==="api.stripe.com"){
  if(auth!=="Bearer sk_test_mock")return json({error:"forbidden"},403);
  if(path==="/v1/subscriptions/search")return json(list(u.searchParams.get("query")?.includes(premium)?[sub]:u.searchParams.get("query")?.includes(starter)?[starterSub]:[]));
  if(path==="/v1/subscriptions")return json(list(u.searchParams.get("customer")==="cus_PremiumQA"?[sub]:u.searchParams.get("customer")==="cus_StarterQA"?[starterSub]:[]));
  if(path==="/v1/customers"&&method==="POST"){const d=await form();return json({id:"cus_FreeQA",livemode:false,metadata:{stylemuse_user_id:d.get("metadata[stylemuse_user_id]")}})}
  if(path==="/v1/checkout/sessions"){
   if(method==="GET")return json(list(pending.has(u.searchParams.get("customer"))?[pending.get(u.searchParams.get("customer"))]:[]));
   const d=await form();if(d.get("managed_payments[enabled]")!=="false")return json({error:{type:"invalid_request_error"}},400);const session={id:"cs_test_mock",url:"https://checkout.stripe.com/c/pay/cs_test_mock",livemode:false,mode:"subscription",client_reference_id:d.get("client_reference_id"),metadata:{stylemuse_plan:d.get("metadata[stylemuse_plan]")}};pending.set(d.get("customer"),session);return json(session);
  }
  if(path==="/v1/billing_portal/sessions")return json({url:"https://billing.stripe.com/p/session/test_mock"});
  if(path.startsWith("/v1/billing_portal/configurations/"))return json({active:true,livemode:false,features:{subscription_cancel:{enabled:true}}});
  if(path.startsWith("/v1/prices/"))return json({active:true,livemode:false,currency:"eur",unit_amount:path.endsWith(process.env.STRIPE_STARTER_PRICE_ID||"price_1UjhsH93G5IAnBrzUGVGoPJJ")?199:799,recurring:{interval:"month",interval_count:1},tax_behavior:"inclusive"});
 }
 if(u.hostname==="api.openai.com"){
  if(path.startsWith("/v1/models/"))return json({id:path.split("/").pop(),object:"model"});
  if(path==="/v1/images/edits")return json({created:1796428800,data:[{b64_json:jpeg}]});
  if(path==="/v1/responses"){
   const d=await body();
   const brief=JSON.stringify(d.input||[]);const custom=brief.includes("Low taper fade, textured top")&&(brief.includes("Thick wavy hair")||(brief.includes("Wavy")&&brief.includes("Thick")&&brief.includes("Short")));
   const content=d.instructions?"Use a heat protectant before styling.":JSON.stringify({hairstyle:"Soft waves",summary:custom?"Custom brief received":brief.includes("Selection mode: automatic")&&!brief.includes("Low taper fade, textured top")?"Automatic recommendation received":"Soft movement",why:"Fits the profile",steps:["Prepare","Style"],tools:["Brush"],salon_request:"Soft waves, please."});
   return json({id:"resp_mock",object:"response",status:"completed",output:[{id:"msg_mock",type:"message",status:"completed",role:"assistant",content:[{type:"output_text",text:content,annotations:[]}]}]});
  }
 }
 return json({error:"Unmocked test upstream "+method+" "+path},501);
};
