"use client";
import {useEffect,useState} from "react";
type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
export default function InstallApp(){
 const [event,E]=useState<InstallEvent|null>(null),[show,S]=useState(false);
 useEffect(()=>{const handle=(e:Event)=>{e.preventDefault();E(e as InstallEvent);S(true)};window.addEventListener("beforeinstallprompt",handle);const installed=()=>S(false);window.addEventListener("appinstalled",installed);return()=>{window.removeEventListener("beforeinstallprompt",handle);window.removeEventListener("appinstalled",installed)}},[]);
 if(!show||!event)return null;
 return <button className="secondary" onClick={async()=>{try{await event.prompt();await event.userChoice;}finally{E(null);S(false);}}}>Install StyleMuse</button>
}
