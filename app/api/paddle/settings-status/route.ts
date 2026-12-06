import {NextResponse} from "next/server";
import {paddleRequest,paddleSelected} from "../../../lib/paddle-billing";
export const dynamic="force-dynamic";
export async function GET(){if(!paddleSelected())return new NextResponse(null,{status:404});
 const read=async(path:string,project:(d:any)=>unknown)=>{try{return {read:true,value:project(await paddleRequest(path))};}catch{return {read:false};}};
 const [paymentMethods,tax,balanceCurrency,defaultPaymentLink]=await Promise.all([
 read("/settings/checkout-payment-methods",d=>Object.entries(d.payment_methods||{}).filter(([,v]:any)=>v.enabled&&v.available).map(([name])=>name)),
 read("/settings/tax",d=>d.default_tax_mode),
 read("/settings/balance-currency",d=>({primary:d.primary,preferred:d.preferred})),
 read("/settings/checkout-url",d=>{const u=new URL(d.default_url);return u.origin+u.pathname;})]);
 return NextResponse.json({paymentMethods,tax,balanceCurrency,defaultPaymentLink,changed:false},{headers:{"Cache-Control":"no-store"}});
}
