// Explicit code release gate: cannot be opened by environment variables alone.
// Set to true only in a reviewed commercial release AFTER legal pages, prices, Paddle approval,
// hosting, renewal/refund and owner approval are complete. Never use live credentials in preview.
export const LIVE_PADDLE_RELEASE_READY=false;
const tierNames=["STARTER","PRO","ADVANCED"] as const;
export type PaddleMode="sandbox"|"production";
export function paddleRuntime(env:Record<string,string|undefined>=process.env,releaseReady:boolean=LIVE_PADDLE_RELEASE_READY){
 const preview=env.VERCEL_ENV==="preview"&&env.PADDLE_ENVIRONMENT==="sandbox";
 const production=env.VERCEL_ENV==="production"&&env.PADDLE_ENVIRONMENT==="live"&&releaseReady&&env.STYLEMUSE_PADDLE_LIVE_ENABLED==="true"&&env.STYLEMUSE_LAUNCH_APPROVED==="true"&&env.PADDLE_LIVE_FULFILLMENT_ENABLED==="true";
 if(!preview&&!production)return null;
 const mode:PaddleMode=preview?"sandbox":"production",prefix=preview?"PADDLE_":"PADDLE_LIVE_";
 const key=env[prefix+"API_KEY"],token=preview?env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN:env.NEXT_PUBLIC_PADDLE_LIVE_CLIENT_TOKEN,secret=env[prefix+"WEBHOOK_SECRET"];
 if(!key?.startsWith(preview?"pdl_sdbx_":"pdl_live_")||!token?.startsWith(preview?"test_":"live_"))return null;
 const prices=Object.fromEntries(tierNames.map(name=>[name,{month:env[prefix+name+"_MONTH_PRICE_ID"]||"",year:env[prefix+name+"_YEAR_PRICE_ID"]||""}])) as Record<typeof tierNames[number],{month:string;year:string}>;
 const ids=Object.values(prices).flatMap(x=>[x.month,x.year]);
 if(production&&(!secret||ids.some(x=>!/^pri_[a-z0-9]{26}$/.test(x))||new Set(ids).size!==6))return null;
 return {mode,key,token,secret,prices,base:preview?"https://sandbox-api.paddle.com":"https://api.paddle.com",tablePrefix:preview?"sm_paddle_preview_":"sm_paddle_live_",portalHost:preview?"sandbox-customer-portal.paddle.com":"customer-portal.paddle.com",fulfillmentEnabled:preview?env.PADDLE_FULFILLMENT_ENABLED==="true":true} as const;
}
export function paddleRequested(env:Record<string,string|undefined>=process.env){return env.VERCEL_ENV==="preview"&&Boolean(env.PADDLE_ENVIRONMENT||env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN)||env.VERCEL_ENV==="production"&&Boolean(paddleRuntime(env));}
