import PaddlePricing from "./PaddlePricing";
import {paddleFulfillmentEnabled} from "../lib/paddle-billing";
import {paddlePageConfig,paddleVisitor} from "../lib/paddle-page-config";
export default async function PaddlePricingPage({paymentLink=false}:{paymentLink?:boolean}){
 try{
 const [config,visitor]=await Promise.all([paddlePageConfig(),paddleVisitor()]);
 return <PaddlePricing {...config} {...visitor} paymentLink={paymentLink} fulfillmentEnabled={paddleFulfillmentEnabled()}/>;
 }catch{return <main className="pricingPage"><section className="pricingHero"><h1>Checkout configuration error</h1><p>Paddle sandbox environment, token or catalog configuration is invalid. No payment can be opened.</p></section></main>;}
}
