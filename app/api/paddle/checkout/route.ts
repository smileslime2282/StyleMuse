import {NextRequest,NextResponse} from "next/server";
import {verifiedUser,trustedOrigin,error,noStore} from "../../../lib/access";
import {paddleRuntime} from "../../../lib/paddle-environment";
import {paddleSelected,paddleFulfillmentEnabled,preparePaddleCheckout,cancelPendingPaddleCheckout,paddleCheckoutStatus,PaddleFlowError} from "../../../lib/paddle-billing";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const failure=(e:unknown)=>e instanceof PaddleFlowError?error(e.message,e.status):error("Paddle checkout temporarily unavailable.",503);
export async function GET(req:NextRequest){if(!paddleSelected())return error("Checkout disabled.",404);try{const u=await verifiedUser(req);if(!u)return error("Sign in first.",401);const state=await paddleCheckoutStatus(u.id);return NextResponse.json({pending:state.pending,fulfillmentEnabled:paddleFulfillmentEnabled(),subscription:state.subscription?{status:state.subscription.status,plan:state.subscription.paddlePlan,verified:state.subscription.verifiedPaid}:null},{headers:noStore});}catch(e){return failure(e);}}
export async function POST(req:NextRequest){
 if(!paddleSelected())return error("Checkout disabled.",404);
 const origin=trustedOrigin(req);if(!origin||paddleRuntime()?.mode==="production"&&!["https://getstylemuse.app","https://www.getstylemuse.app"].includes(origin))return error("Invalid request origin.",403);
 try{const u=await verifiedUser(req);if(!u)return error("Sign in with a verified email first.",401);
 const raw=await req.text();if(raw.length>1024)return error("Invalid checkout request.",400);
 const d=JSON.parse(raw);
 if(d.action==="cancel"){await cancelPendingPaddleCheckout(u.id);return NextResponse.json({ok:true},{headers:noStore});}
 if(typeof d.priceId!=="string")return error("Choose a plan first.",400);
 const transactionId=await preparePaddleCheckout(u,d.priceId);return NextResponse.json({transactionId},{headers:noStore});
 }catch(e){return failure(e);}
}
