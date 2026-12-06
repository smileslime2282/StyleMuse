// Read-only existing sandbox account audit. Never log IDs, emails, payment data or secrets.
import {readFileSync} from "node:fs";
import ts from "typescript";
if(process.env.STYLEMUSE_PAID_AUDIT!=="1"||process.env.VERCEL_ENV!=="preview"||process.env.PADDLE_ENVIRONMENT!=="sandbox"||!process.env.PADDLE_API_KEY?.includes("_sdbx"))throw Error("Explicit sandbox-only audit required.");
const sb=process.env.SUPABASE_URL,role=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!sb||!role)throw Error("Sandbox database unavailable.");
const src=readFileSync(new URL("../app/lib/paddle-payment-proof.ts",import.meta.url),"utf8");
const out=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {activePaid,ownedTransaction,paidTransaction}=await import("data:text/javascript;base64,"+Buffer.from(out).toString("base64"));
const headers={apikey:role,Authorization:"Bearer "+role};
async function read(path){const r=await fetch(sb+"/rest/v1/"+path,{headers,signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error("Database read HTTP "+r.status);return r.json();}
async function paddle(path){const r=await fetch("https://sandbox-api.paddle.com"+path,{headers:{Authorization:"Bearer "+process.env.PADDLE_API_KEY},signal:AbortSignal.timeout(15000)});if(!r.ok){const d=await r.json().catch(()=>({}));const code=d.error?.code;throw Error("Paddle read HTTP "+r.status+(typeof code==="string"&&/^[a-z0-9_]{1,80}$/.test(code)?" "+code:""));}return (await r.json()).data;}
const rows=await read("sm_paddle_preview_checkout?closed_at=is.null&transaction_id=not.is.null&select=price_id,customer_id,transaction_id&limit=20");
const summary={linked:rows.length,completed:0,active:0,verifiedPaidPeriod:0,verifiedCapturedPayment:0,receivedCompletion:0,failures:0};
for(const row of rows){try{
 const t=await paddle("/transactions/"+row.transaction_id+"?include=adjustments");if(!ownedTransaction(t,row)||t.status!=="completed")continue;
 summary.completed++;if(paidTransaction(t))summary.verifiedCapturedPayment++;
 const receipts=await read("sm_paddle_preview_events?event_type=eq.transaction.completed&subject_id=eq."+row.transaction_id+"&select=event_id&limit=1");if(receipts.length)summary.receivedCompletion++;
 if(typeof t.subscription_id!=="string"||!/^sub_[a-z0-9]{26}$/.test(t.subscription_id))continue;
 const s=await paddle("/subscriptions/"+t.subscription_id);if(s.status==="active")summary.active++;
 if(await activePaid(row,t,s,paddle))summary.verifiedPaidPeriod++;
}catch(e){summary.failures++;console.log("[STYLEMUSE_PAID_AUDIT] Read failed: "+(typeof e.message==="string"&&/^(Paddle|Database) read HTTP \d{3}( [a-z0-9_]+)?$/.test(e.message)?e.message:"provider verification unavailable"));}}
console.log("[STYLEMUSE_PAID_AUDIT] "+JSON.stringify(summary));
