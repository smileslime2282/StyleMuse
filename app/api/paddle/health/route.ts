import {NextResponse} from "next/server";
import {paddleSandboxConfig,validPaddlePrice} from "../../../lib/paddle-config";
export const dynamic="force-dynamic";
export async function GET(){
 if(process.env.VERCEL_ENV!=="preview")return new NextResponse(null,{status:404});
 const c=paddleSandboxConfig();
 async function read(path:string){if(!c)return null;try{const r=await fetch(c.base+path,{headers:{Authorization:"Bearer "+c.key},cache:"no-store",signal:AbortSignal.timeout(8000)});return r.ok?(await r.json()).data:null;}catch{return null;}}
 const [starter,premium]=await Promise.all([read("/prices/"+(c?.prices.starter||"")),read("/prices/"+(c?.prices.premium||""))]);
 return NextResponse.json({configured:!!c,starter:validPaddlePrice(starter,"starter"),premium:validPaddlePrice(premium,"premium"),checkoutEnabled:false,liveBilling:false},{headers:{"Cache-Control":"no-store"}});
}
