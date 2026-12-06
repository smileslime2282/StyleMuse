// Pure payment proof shared by application and read-only sandbox verification.
export const paddleId=(v:unknown,prefix:string):v is string=>typeof v==="string"&&new RegExp("^"+prefix+"_[a-z0-9]{26}$").test(v);
export type OwnedCheckout={price_id:string;customer_id:string|null;transaction_id:string|null};
export const priceMatch=(items:any,price:string)=>Array.isArray(items)&&items.length===1&&items[0].quantity===1&&(items[0].price?.id||items[0].price_id)===price;
export const stamp=(v:unknown)=>typeof v==="string"?Date.parse(v):NaN;
export function ownedTransaction(t:any,row:OwnedCheckout){return paddleId(t?.id,"txn")&&t.id===row.transaction_id&&paddleId(t.customer_id,"ctm")&&t.customer_id===row.customer_id&&t.collection_mode==="automatic"&&priceMatch(t.items,row.price_id);}
const amount=(n:unknown)=>typeof n==="string"&&/^\d{1,15}$/.test(n)?Number(n):NaN;
export function paidTransaction(t:any){
 if(t?.status!=="completed")return false;
 const total=amount(t.details?.totals?.grand_total),balance=amount(t.details?.totals?.balance);
 if(!(total>0)||balance!==0||!Array.isArray(t.payments))return false;
 const captured=t.payments.filter((p:any)=>p.status==="captured").map((p:any)=>amount(p.amount));
 if(captured.some((a:number)=>!Number.isFinite(a))||captured.reduce((a:number,b:number)=>a+b,0)<total)return false;
 const adjustments=t.adjustments;
 if(adjustments!==undefined&&adjustments!==null&&!Array.isArray(adjustments))return false;
 return !(adjustments||[]).some((a:any)=>["refund","chargeback","chargeback_warning","credit"].includes(a.action)&&!["rejected","reversed"].includes(a.status));
}
export async function activePaid(row:OwnedCheckout,t:any,s:any,request:(path:string)=>Promise<any>,now=Date.now()){
 if(!ownedTransaction(t,row)||t.status!=="completed"||!paddleId(t.subscription_id,"sub")||s?.id!==t.subscription_id||s.customer_id!==row.customer_id||!priceMatch(s.items,row.price_id)||s.status!=="active")return false;
 const start=stamp(s.current_billing_period?.starts_at),end=stamp(s.current_billing_period?.ends_at);
 if(!Number.isFinite(start)||start>now+60000||!(end>now&&end>start))return false;
 const periodMatch=(x:any)=>stamp(x.billing_period?.starts_at)===start&&stamp(x.billing_period?.ends_at)===end;
 if(periodMatch(t))return paidTransaction(t);
 // Initial checkout may have null billing_period. Verify the initial billing timestamp,
 // never the last update timestamp (which can change long after payment).
 if(!t.billing_period&&Math.abs(start-stamp(t.billed_at||t.created_at))<3600000)return paidTransaction(t);
 const list=await request("/transactions?"+new URLSearchParams({subscription_id:s.id,status:"completed",per_page:"30"}));
 if(!Array.isArray(list))return false;
 const current=list.find(x=>paddleId(x.id,"txn")&&x.subscription_id===s.id&&x.customer_id===row.customer_id&&x.collection_mode==="automatic"&&priceMatch(x.items,row.price_id)&&periodMatch(x));
 if(!current)return false;
 const verified=await request("/transactions/"+current.id+"?include=adjustments");
 return verified.id===current.id&&verified.subscription_id===s.id&&verified.customer_id===row.customer_id&&verified.collection_mode==="automatic"&&priceMatch(verified.items,row.price_id)&&periodMatch(verified)&&paidTransaction(verified);
}
