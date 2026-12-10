import PaddlePricingPage from "../../pricing/PaddlePricingPage";
import PlannedPricing from "../../pricing/PlannedPricing";
import {isPublicPrelaunch} from "../../lib/public-release";
export const dynamic="force-dynamic";
export default function Checkout(){return isPublicPrelaunch()?<PlannedPricing/>:<PaddlePricingPage paymentLink/>;}
