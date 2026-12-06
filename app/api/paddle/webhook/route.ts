import {NextResponse} from "next/server";
import {paddleFulfillmentEnabled} from "../../../lib/paddle-billing";
import {paddleRuntime} from "../../../lib/paddle-environment";
import {createHmac,timingSafeEqual} from "node:crypto";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const events=new Set(["transaction.canceled","transaction.completed","transaction.past_due","transaction.payment_failed","subscription.activated","subscription.canceled","subscription.created","subscription.past_due","subscription.paused","subscription.resumed","subscription.updated","adjustment.created","adjustment.updated"]);
const reply=(status:number,body:object)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(){if(process.env.VERCEL_ENV!=="preview")return new NextResponse(null,{status:404});return reply(200,{receiptEndpoint:true,signatureConfigured:!!paddleRuntime()?.secret,fulfillmentEnabled:paddleFulfillmentEnabled()});}
export async function POST(req:Request){
 const c=paddleRuntime();if(!c)return new NextResponse(null,{status:404});
 const secret=c.secret,url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!secret||!url||!key)return reply(503,{error:"Webhook not configured"});
 const signature=req.headers.get("paddle-signature")||"";
 if(signature.length>2048)return reply(401,{error:"Invalid signature"});
 const parts=signature.split(";").map(x=>x.trim());
 const ts=parts.filter(x=>x.startsWith("ts="));
 if(ts.length!==1||!/^ts=\d{10}$/.test(ts[0]))return reply(401,{error:"Invalid signature"});
 const timestamp=ts[0].slice(3);
 if(Math.abs(Date.now()/1000-Number(timestamp))>5)return reply(401,{error:"Expired signature"});
 if(Number(req.headers.get("content-length")||0)>262144)return reply(413,{error:"Payload too large"});
 try{
 const raw=Buffer.from(await req.arrayBuffer());
 if(raw.length>262144)return reply(413,{error:"Payload too large"});
 const expected=createHmac("sha256",secret).update(timestamp+":").update(raw).digest();
 const valid=parts.filter(x=>/^h1=[0-9a-f]{64}$/i.test(x)).some(x=>timingSafeEqual(expected,Buffer.from(x.slice(3),"hex")));
 if(!valid)return reply(401,{error:"Invalid signature"});
 let e:any;try{e=JSON.parse(raw.toString("utf8"));}catch{return reply(400,{error:"Invalid event"});}
 if(!events.has(e?.event_type))return reply(200,{ignored:true});
 const prefix=e.event_type.startsWith("transaction.")?"txn_":e.event_type.startsWith("subscription.")?"sub_":"adj_";
 if(typeof e.event_id!=="string"||!/^evt_[a-zA-Z0-9]{1,60}$/.test(e.event_id)||typeof e.data?.id!=="string"||!e.data.id.startsWith(prefix)||!/^(txn|sub|adj)_[a-zA-Z0-9]{1,60}$/.test(e.data.id)||typeof e.occurred_at!=="string"||!Number.isFinite(Date.parse(e.occurred_at)))return reply(400,{error:"Invalid event"});
 // Only persist the minimal receipt, not customer addresses, emails or full payment payloads.
 const r=await fetch(url+"/rest/v1/"+c.tablePrefix+"events?on_conflict=event_id",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify({event_id:e.event_id,event_type:e.event_type,subject_id:e.data.id,occurred_at:e.occurred_at}),cache:"no-store",signal:AbortSignal.timeout(3000)});
 if(!r.ok)return reply(503,{error:"Receipt storage unavailable"});
 return reply(200,{received:true});
 }catch{return reply(503,{error:"Webhook unavailable"});}
}
