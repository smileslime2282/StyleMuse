"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {authenticatedFetch} from "../lib/client-auth";
export default function WelcomeStatus({sandbox=true}:{sandbox?:boolean}){
 const [notice,setNotice]=useState(sandbox?"Checking your test subscription…":"Checking your subscription…"),[checking,setChecking]=useState(true);
 async function check(){setChecking(true);try{
 const r=await authenticatedFetch("/api/paddle/checkout",{cache:"no-store"});
 if(r.status===401){setNotice("Sign in to check your linked subscription.");return;}
 if(!r.ok){setNotice("Subscription verification unavailable. Refresh to try again.");return;}
 const d=await r.json();
 if(d.subscription?.verified)setNotice(d.fulfillmentEnabled?"Your subscription is verified. Open your account to see your AI credits.":"Your subscription is verified. AI credits are disabled until testing is complete.");
 else if(d.subscription)setNotice("Subscription status: "+String(d.subscription.status)+". AI credits require a verified active paid period.");
 else setNotice(d.pending?"Payment verification is still pending. Refresh to check again.":"No linked subscription has been verified.");
 }catch{setNotice("Subscription verification unavailable. Refresh to try again.");}finally{setChecking(false);}}
 useEffect(()=>{void check()},[]);
 return <main className="pricingPage"><section className="pricingHero"><span className="eyebrow">STYLEMUSE{sandbox?" · SANDBOX":""}</span><h1>Welcome to StyleMuse.</h1><p role="status" aria-live="polite">{notice}</p><p>{sandbox?"No real money is charged. ":""}A visit to this page is not proof of payment.</p><div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap"}}><Link className="primary planCta" href="/account">My account</Link><button className="secondary" type="button" disabled={checking} onClick={()=>void check()}>Refresh status</button><Link className="secondary" href="/pricing">Back to plans</Link></div></section></main>;
}
