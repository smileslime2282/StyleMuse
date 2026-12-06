import {NextResponse} from "next/server";
import {paddlePageConfig} from "../../../lib/paddle-page-config";
export const dynamic="force-dynamic";
export async function GET(){
 if(process.env.VERCEL_ENV!=="preview")return new NextResponse(null,{status:404});
 try{
 const c=await paddlePageConfig();
 return NextResponse.json({environment:c.environment,prices:Object.fromEntries(c.tiers.map(t=>[t.name,{month:!!t.priceId.month,year:!!t.priceId.year}])),fulfillmentEnabled:false},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"Sandbox configuration unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});}
}
