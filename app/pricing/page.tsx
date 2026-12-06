import type {Metadata} from "next";
import PricingContent from "./PricingContent";
import PaddlePricingPage from "./PaddlePricingPage";
import {billingConfig} from "../lib/billing-config";
export const metadata:Metadata={title:"StyleMuse Premium — Your personal hair studio",description:"Compare StyleMuse Starter and Premium plans, AI hairstyle ideas, virtual try-ons and personal styling guidance."};
export const dynamic="force-dynamic";
export default function PricingPage(){
 if(process.env.VERCEL_ENV==="preview"&&(process.env.PADDLE_ENVIRONMENT||process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN))return <PaddlePricingPage/>;
 const c=billingConfig();
 return <PricingContent mode={c?.live?"live":c?"test":"disabled"}/>;
}
