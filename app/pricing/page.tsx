import type {Metadata} from "next";
import PricingContent from "./PricingContent";
import PlannedPricing from "./PlannedPricing";
import PaddlePricingPage from "./PaddlePricingPage";
import {billingConfig} from "../lib/billing-config";
export const metadata:Metadata={title:"StyleMuse Plans — Starter, Pro and Advanced",description:"Compare StyleMuse subscription plans for AI hairstyle recommendations and virtual try-on.",alternates:{canonical:"/pricing"}};
export const dynamic="force-dynamic";
export default function PricingPage(){
 if(process.env.VERCEL_ENV==="preview"&&(process.env.PADDLE_ENVIRONMENT||process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN))return <PaddlePricingPage/>;
 const c=billingConfig();
 if(!c)return <PlannedPricing/>;
 return <PricingContent mode={c?.live?"live":c?"test":"disabled"}/>;
}
