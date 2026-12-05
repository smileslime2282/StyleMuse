"use client";
import {useEffect,useState} from "react";
import {authenticatedFetch} from "../lib/client-auth";
import {useLocale} from "../lib/locale";
export default function PrivacyRequest(){
 const {pick}=useLocale();
 const [status,S]=useState(""),[busy,B]=useState(true),[notice,N]=useState("");
 useEffect(()=>{let mounted=true;authenticatedFetch("/api/account/privacy",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);if(mounted)S(d.request?.status||"");}).catch(()=>{if(mounted)N("Privacy request status unavailable.");}).finally(()=>{if(mounted)B(false);});return()=>{mounted=false};},[]);
 async function submit(action:"request"|"withdraw"){
 if(busy)return;
 if(!window.confirm(action==="request"?pick("Request permanent account deletion? This does not cancel any subscription or delete your account immediately.","Zatraži trajno brisanje naloga? Ovo ne otkazuje pretplatu niti odmah briše nalog.","Dauerhafte Kontolöschung beantragen? Das beendet kein Abo und löscht dein Konto nicht sofort."):pick("Withdraw your deletion request?","Povući zahtev za brisanje naloga?","Löschantrag zurückziehen?")))return;
 B(true);N("");try{const r=await authenticatedFetch("/api/account/privacy",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,confirm:true})});const d=await r.json();if(!r.ok)throw Error(d.error);S(d.request?.status||"");N(d.request?.status==="reviewing"?pick("Your request is already being reviewed.","Tvoj zahtev je već u obradi.","Dein Antrag wird bereits geprüft."):d.request?.status==="pending"?pick("Request recorded. Account deletion requires review; it is not complete.","Zahtev je evidentiran. Brisanje naloga zahteva proveru i još nije izvršeno.","Antrag erfasst. Die Kontolöschung muss geprüft werden und ist noch nicht erfolgt."):pick("Request withdrawn.","Zahtev je povučen.","Antrag zurückgezogen."));}catch(e){N(e instanceof Error?e.message:"Please try again.");}finally{B(false);}
 }
 return <div><p>{pick("You can request permanent account deletion. Cancel active subscriptions separately. Your request will be reviewed before any data is erased.","Možeš zatražiti trajno brisanje naloga. Aktivne pretplate otkaži zasebno. Zahtev se proverava pre brisanja podataka.","Du kannst die dauerhafte Kontolöschung beantragen. Aktive Abos müssen separat gekündigt werden. Der Antrag wird vor der Löschung geprüft.")}</p>{status==="reviewing"?<p>{pick("Deletion request under review.","Zahtev za brisanje je u obradi.","Löschantrag wird geprüft.")}</p>:<button className="secondary dangerAction" type="button" disabled={busy} onClick={()=>void submit(status==="pending"?"withdraw":"request")}>{status==="pending"?pick("Withdraw deletion request","Povuci zahtev za brisanje","Löschantrag zurückziehen"):pick("Request account deletion","Zatraži brisanje naloga","Kontolöschung beantragen")}</button>}<p role="status">{notice}</p></div>
}
