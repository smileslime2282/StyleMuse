import "server-only";
export type BillingConfig={environment:"preview"|"production";key:string;price:string;starterPrice:string;live:boolean;managed:boolean;portal:string|null};
export function billingConfig():BillingConfig|null{
 const key=process.env.STRIPE_SECRET_KEY,price=process.env.STRIPE_PRICE_ID;
 const starterPrice=process.env.STRIPE_STARTER_PRICE_ID||(process.env.VERCEL_ENV==="preview"?"price_1UjPa893G5IAnBrz8IpgY0Cf":"");
 if(!starterPrice||starterPrice===price||!/^price_[A-Za-z0-9_]+$/.test(starterPrice))return null;
 if(!key||!price||!/^price_[A-Za-z0-9_]+$/.test(price))return null;
 if(process.env.VERCEL_ENV==="preview"&&key.startsWith("sk_test_"))return {environment:"preview",key,price,starterPrice,live:false,managed:process.env.STYLEMUSE_TEST_MANAGED_PAYMENTS==="true",portal:"bpc_1Uj5V393G5IAnBrz1vvjozyW"};
 // A live key alone NEVER activates billing. Requires explicit owner-approved switch.
 if(process.env.VERCEL_ENV==="production"&&process.env.STYLEMUSE_LIVE_BILLING_ENABLED==="true"&&key.startsWith("sk_live_")&&process.env.STYLEMUSE_LIVE_MANAGED_PAYMENTS==="true")return {environment:"production",key,price,starterPrice,live:true,managed:true,portal:null};
 return null;
}
export function stripeHeaders(c:BillingConfig){return {Authorization:"Bearer "+c.key,...(c.managed?{"Stripe-Version":"2025-03-31.basil"}:{})};}
export function allowedBillingOrigin(origin:string,c:BillingConfig){
 return c.live?["https://getstylemuse.app","https://www.getstylemuse.app"].includes(origin):/^https:\/\/[A-Za-z0-9.-]+\.vercel\.app$/.test(origin);
}
