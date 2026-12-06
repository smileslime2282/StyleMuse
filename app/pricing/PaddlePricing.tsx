"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {authenticatedFetch,accountUser} from "../lib/client-auth";
import {extraText} from "../lib/studio-extras";
import {useLocale} from "../lib/locale";
import {planText,planFeatureText} from "../lib/plan-locale";
import LegalLinks from "../components/LegalLinks";
import {initializePaddle,type Paddle} from "@paddle/paddle-js";
import type {Tier} from "../lib/paddle-tiers";
type Period="month"|"year";
type Config={environment:"sandbox"|"production";token:string;tiers:Tier[];countryCode?:string;email?:string;paymentLink?:boolean;fulfillmentEnabled:boolean};
type PreviewRequest=Parameters<Paddle["PricePreview"]>[0];
type CheckoutRequest=Parameters<Paddle["Checkout"]["open"]>[0];
const strings={
 en:{title:"Your look. Your plan.",intro:"Explore your personal AI hairstyle studio.",month:"Monthly",year:"Yearly",perMonth:"per month",perYear:"per year",subscribe:"Subscribe",missing:"Not configured",loading:"Loading price…",error:"Price unavailable",note:"Sandbox only · no real charges. These test payments do not activate AI credits yet.",tax:"Estimated total including applicable tax. Final total may change if you update your address.",pending:"Test checkout",advanced:"Advanced plan benefits pending confirmation"},
 sr:{title:"Tvoj stil. Tvoj paket.",intro:"Izaberi svoj lični AI studio za frizure.",month:"Mesečno",year:"Godišnje",perMonth:"mesečno",perYear:"godišnje",subscribe:"Pretplati se",missing:"Još nije podešeno",loading:"Učitavanje cene…",error:"Cena nije dostupna",note:"Samo testni režim · bez stvarne naplate. Testne uplate još ne aktiviraju AI kredite.",tax:"Procenjeni iznos sa primenljivim porezom. Konačna cena može se promeniti ako promeniš adresu.",pending:"Testna naplata",advanced:"Pogodnosti Advanced paketa još nisu potvrđene"},
 de:{title:"Dein Look. Dein Tarif.",intro:"Entdecke dein persönliches KI-Frisurenstudio.",month:"Monatlich",year:"Jährlich",perMonth:"pro Monat",perYear:"pro Jahr",subscribe:"Abonnieren",missing:"Noch nicht eingerichtet",loading:"Preis wird geladen…",error:"Preis nicht verfügbar",note:"Nur Sandbox · keine echten Zahlungen. Testzahlungen aktivieren noch keine KI-Kontingente.",tax:"Geschätzter Gesamtpreis inkl. anwendbarer Steuern. Bei einer Adressänderung kann sich der Preis ändern.",pending:"Testzahlung",advanced:"Leistungen für Advanced noch nicht bestätigt"}
};
let sdkPromise:Promise<Paddle|undefined>|undefined;
let reportCheckoutError:((message:string)=>void)|undefined;
let reportCheckoutClosed:(()=>void)|undefined;
function loadSDK(environment:"sandbox"|"production",token:string){
 if(!token.startsWith(environment==="sandbox"?"test_":"live_"))return Promise.reject(Error("Invalid checkout configuration"));
 return sdkPromise??=initializePaddle({environment,token,eventCallback:event=>{
 if(event.name==="checkout.closed"||event.name==="checkout.completed")reportCheckoutClosed?.();
 if(event.name==="checkout.error"){
 reportCheckoutClosed?.();
 const code=(event as {code?:unknown}).code;
 reportCheckoutError?.("Checkout error"+(typeof code==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(code)?" ("+code+")":"")+". Please try again.");
 }
 },checkout:{settings:{displayMode:"overlay",variant:"one-page",successUrl:window.location.origin+"/welcome"}}}).catch(e=>{sdkPromise=undefined;throw e;});
}
export default function PaddlePricing({environment,token,tiers,countryCode,email,paymentLink,fulfillmentEnabled}:Config){
 const [checkoutOpen,setCheckoutOpen]=useState(false),[opening,setOpening]=useState(false),[paddle,setPaddle]=useState<Paddle>(),[period,setPeriod]=useState<Period>("month"),[prices,setPrices]=useState<Record<string,string|null>>({}),[error,setError]=useState(""),[attempt,setAttempt]=useState(0);
 const {lang,labels}=useLocale();const tr=(s:string)=>planText(lang,s);
 const [canSubscribe,setCanSubscribe]=useState(Boolean(email)),[checkingAuth,setCheckingAuth]=useState(!email);
 useEffect(()=>{let active=true;if(email){setCanSubscribe(true);setCheckingAuth(false);return;}setCheckingAuth(true);accountUser().then(u=>{if(active)setCanSubscribe(Boolean(u))}).catch(()=>{if(active)setCanSubscribe(false)}).finally(()=>{if(active)setCheckingAuth(false)});return()=>{active=false};},[email]);
 useEffect(()=>{let active=true;reportCheckoutError=setError;reportCheckoutClosed=()=>setCheckoutOpen(false);loadSDK(environment,token).then(p=>{if(active){if(p)setPaddle(p);else setError("Paddle initialization failed.");}}).catch(()=>{if(active)setError("Paddle initialization failed.");});return()=>{active=false;if(reportCheckoutError===setError){reportCheckoutError=undefined;reportCheckoutClosed=undefined;}};},[environment,token]);
 useEffect(()=>{if(!paddle)return;let active=true;
 const ids=tiers.map(t=>t.priceId[period]).filter(Boolean);
 for(const id of ids){const input={items:[{priceId:id,quantity:1}],...(countryCode?{address:{countryCode}}:{})} as PreviewRequest;
 paddle.PricePreview(input).then(result=>{
 const item=result.data.details.lineItems.find(i=>i.price.id===id);
 const expected=period==="month"?"month":"year";
 const cycle=item?.price?.billingCycle;
 const valid=cycle?.interval===expected&&cycle.frequency===1;
 const total=valid?item?.formattedTotals?.total:undefined;
 if(active)setPrices(p=>({...p,[id]:typeof total==="string"&&total?total:null}));
 }).catch(()=>{if(active)setPrices(p=>({...p,[id]:null}));});}
 return()=>{active=false;};},[paddle,period,countryCode,tiers,attempt]);
 const t=lang==="sr"?strings.sr:lang==="de"?strings.de:strings.en;
 async function subscribe(id:string){
 if(!paddle||!prices[id]||opening||checkoutOpen||!canSubscribe||checkingAuth)return;
 setError("");setOpening(true);
 try{
 // Bind checkout to the verified account, including refreshed sessions.
 const settings={displayMode:"overlay",variant:"one-page",successUrl:window.location.origin+"/welcome",allowLogout:false,showAddDiscounts:false} as const;
 if(canSubscribe){
 const response=await authenticatedFetch("/api/paddle/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({priceId:id})});
 const d=await response.json();
 if(!response.ok){setError(typeof d.error==="string"?d.error:"Checkout preparation failed.");return;}
 if(typeof d.transactionId!=="string"||!/^txn_[a-z0-9]{26}$/.test(d.transactionId))throw Error("Invalid checkout transaction.");
 setCheckoutOpen(true);
 paddle.Checkout.open({transactionId:d.transactionId,settings} as CheckoutRequest);
 }
 }catch{setCheckoutOpen(false);setError("Checkout could not open. Please try again.");}finally{setOpening(false);}
 }
 return <main className="pricingPage"><header className="pricingNav"><Link className="brand" href="/">style<span>muse</span><i>.</i></Link><Link href="/account" className="pricingBack">{labels.account}</Link></header><section className="pricingHero"><span className="eyebrow">STYLEMUSE{environment==="sandbox"?" · SANDBOX":""}</span><h1>{tr("Your look. Your plan.")}</h1><p>{tr("Explore your personal AI hairstyle studio.")}</p><p role="status">{environment==="sandbox"?tr("Sandbox only · no real charges."):"Recurring subscriptions. Review the total and billing interval before paying."}</p>{!canSubscribe&&!checkingAuth&&<p><Link href="/account">{tr("Sign in to subscribe")}</Link></p>}{paymentLink&&environment==="sandbox"&&<p>{t.pending}</p>}<div aria-label="Billing period" style={{display:"flex",justifyContent:"center",gap:8,margin:"24px 0"}}>{(["month","year"] as const).map(p=><button type="button" className="secondary" key={p} aria-pressed={period===p} onClick={()=>setPeriod(p)}>{p==="month"?tr("Monthly"):tr("Yearly")}</button>)}</div></section>{error&&<p role="alert" style={{textAlign:"center",margin:"0 auto 20px"}}>{error}</p>}<section id="plans" className="planGrid paddlePlans">{tiers.map(tier=>{const id=tier.priceId[period],formatted=prices[id];return <article key={tier.name} className={"planCard"+(tier.name==="Pro"?" planFeatured":"")}><p className="planName">{tier.name}</p><div className="planPrice" aria-live="polite">{!id?tr("Not configured"):formatted===null?tr("Price unavailable"):formatted||tr("Loading price…")}<small>{period==="month"?tr("per month"):tr("per year")}</small></div><p className="planDescription">{tier.description}</p><ul>{tier.features.map(feature=><li key={feature}><span>✦</span>{planFeatureText(lang,feature)}</li>)}</ul>{checkingAuth?<button className="primary planCta" type="button" disabled>{extraText(lang,"Checking your account…")}</button>:!canSubscribe?<Link className="primary planCta" href="/account">{tr("Sign in to subscribe")}</Link>:<button className="primary planCta" type="button" disabled={opening||checkoutOpen||!paddle||!id||!formatted} onClick={()=>void subscribe(id)}>{opening?tr("Opening…"):tr("Subscribe")}</button>}{formatted===null&&<button className="secondary" onClick={()=>{setPrices(p=>{const next={...p};delete next[id];return next;});setAttempt(a=>a+1);}}>{tr("Retry")}</button>}</article>;})}</section><p style={{maxWidth:760,margin:"24px auto",textAlign:"center"}}>{t.tax}</p><section className="pricingFaq"><h2>{tr("Before subscribing")}</h2><p>{environment==="sandbox"?"Test subscriptions":"Subscriptions"} renew monthly or yearly until canceled. AI allowances reset monthly. See <Link href="/refunds">cancellation and refunds</Link>.</p></section><footer className="pricingFooter"><LegalLinks/><a href="mailto:getstylemuse@gmail.com">getstylemuse@gmail.com</a></footer><style>{".paddlePlans{max-width:1120px;grid-template-columns:repeat(3,minmax(0,1fr))}.paddlePlans .planPrice{font-size:clamp(24px,3vw,40px);overflow-wrap:anywhere}.paddlePlans .planCta{margin-top:auto}@media(max-width:850px){.paddlePlans{max-width:480px;grid-template-columns:1fr}}"}</style></main>;
}
