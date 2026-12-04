import type {Metadata} from "next";
import PricingContent from "./PricingContent";
export const metadata:Metadata={title:"StyleMuse Premium — Your personal hair studio",description:"Compare StyleMuse Free and Premium plans, AI hairstyle ideas, virtual try-ons and personal styling guidance."};
export const dynamic="force-dynamic";
export default function PricingPage(){
 const testCheckout=process.env.VERCEL_ENV==="preview"&&Boolean(process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")&&process.env.STRIPE_PRICE_ID);
 return <PricingContent testCheckout={testCheckout}/>;
}
