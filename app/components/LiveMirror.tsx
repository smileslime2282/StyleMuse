"use client";
import {useEffect,useRef,useState} from "react";
import type {FaceLandmarker,ImageSegmenter,NormalizedLandmark} from "@mediapipe/tasks-vision";
import {smoothAnchor} from "../lib/mirror-motion";
import {createHairProjection} from "../lib/hair-projection";
import {mirrorText} from "../lib/mirror-locale";
import {extraText} from "../lib/studio-extras";

type Point={x:number;y:number};
function anchor(points:NormalizedLandmark[],w:number,h:number){
 const a=points[33],b=points[263],nose=points[1],chin=points[152],forehead=points[10];
 if(!a||!b||!nose||!chin||!forehead)return null;
 const x=(a.x+b.x)*w/2,y=(a.y+b.y)*h/2,dx=(b.x-a.x)*w,dy=(b.y-a.y)*h;
 const width=Math.hypot(dx,dy),height=Math.hypot((chin.x-forehead.x)*w,(chin.y-forehead.y)*h);
 if(![x,y,width,height,chin.z,forehead.z].every(Number.isFinite)||width<12||height<20)return null;
 return {x,y,width,height,roll:Math.atan2(dy,dx),yaw:Math.max(-1,Math.min(1,((nose.x*w-x)*dx+(nose.y*h-y)*dy)/(width*width)*2)),pitch:Math.max(-1,Math.min(1,(chin.z-forehead.z)*w/height))};
}
type Anchor=NonNullable<ReturnType<typeof anchor>>;
const WASM="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const FACE="https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const HAIR="https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/latest/hair_segmenter.tflite";

export default function LiveMirror({image,lang="en"}:{image:string;lang?:string}){
 const video=useRef<HTMLVideoElement>(null),canvas=useRef<HTMLCanvasElement>(null),meshCanvas=useRef<HTMLCanvasElement>(null);
 const projection=useRef<ReturnType<typeof createHairProjection>>(null);
 const stream=useRef<MediaStream|null>(null),face=useRef<FaceLandmarker|null>(null),seg=useRef<ImageSegmenter|null>(null);
 const frame=useRef(0),generation=useRef(0),running=useRef(false),sizeRef=useRef(100),offsetRef=useRef(0);
 const [active,A]=useState(false),[loading,L]=useState(false),[error,E]=useState(""),[tracking,T]=useState(false),[showHair,S]=useState(true);
 const showRef=useRef(true);
 const [opacity,setOpacity]=useState(100),[hairSize,setHairSize]=useState(100),[offset,setOffset]=useState(0);
 const [spatial,setSpatial]=useState(false);
 const pick=(en:string,sr:string,de:string)=>mirrorText(lang,en,sr,de);
 function release(){
  generation.current++;running.current=false;cancelAnimationFrame(frame.current);
  stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;
  try{projection.current?.close()}catch{}projection.current=null;
  try{face.current?.close()}catch{}face.current=null;try{seg.current?.close()}catch{}seg.current=null;
  if(video.current)video.current.srcObject=null;
  const c=canvas.current;c?.getContext("2d")?.clearRect(0,0,c.width,c.height);
 }
 function stop(){release();A(false);L(false);T(false);setSpatial(false);}
 useEffect(()=>{const hidden=()=>{if(document.hidden)stop()};const leaving=()=>stop();document.addEventListener("visibilitychange",hidden);window.addEventListener("pagehide",leaving);return()=>{document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",leaving);release();};},[image]);
 async function start(){
  if(loading||active||running.current)return;
  running.current=true;E("");L(true);T(false);showRef.current=true;S(true);const run=++generation.current;
  const current=()=>run===generation.current;
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error("Camera not supported.");
   const vision=await import("@mediapipe/tasks-vision"),files=await vision.FilesetResolver.forVisionTasks(WASM);
   if(!current())return;
   const source=new Image();source.src=image;await source.decode();
   if(!current())return;
   const w=Math.min(source.naturalWidth,768),h=Math.round(w*source.naturalHeight/source.naturalWidth);
   const portrait=document.createElement("canvas");portrait.width=w;portrait.height=h;
   const pc=portrait.getContext("2d",{willReadFrequently:true});if(!pc)throw Error("Canvas unavailable.");
   pc.drawImage(source,0,0,w,h);
   const f=await vision.FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:FACE,delegate:"CPU"},runningMode:"IMAGE",numFaces:1});
   if(!current()){f.close();return;}face.current=f;
   const landmarks=f.detect(portrait).faceLandmarks[0],base=landmarks&&anchor(landmarks,w,h);
   if(!base)throw Error("No clear face in generated preview.");
   const s=await vision.ImageSegmenter.createFromOptions(files,{baseOptions:{modelAssetPath:HAIR,delegate:"CPU"},runningMode:"IMAGE",outputCategoryMask:true,outputConfidenceMasks:true});
   if(!current()){s.close();return;}seg.current=s;
   let pixels=0;
   s.segment(portrait,result=>{
    const mask=result.categoryMask;if(!mask)throw Error("Hair mask unavailable.");
    const maskCanvas=document.createElement("canvas");maskCanvas.width=mask.width;maskCanvas.height=mask.height;
    const mc=maskCanvas.getContext("2d");if(!mc)throw Error("Mask canvas unavailable.");
    const labels=mask.getAsUint8Array(),rgba=mc.createImageData(mask.width,mask.height);
    const hairConfidence=result.confidenceMasks?.[1];
    const confidence=hairConfidence&&hairConfidence.width===mask.width&&hairConfidence.height===mask.height?hairConfidence.getAsFloat32Array():null;
    for(let i=0;i<labels.length;i++){
      if(labels[i]===1)pixels++;
      if(confidence){const c=confidence[i];if(c>.32){const t=Math.max(0,Math.min(1,(c-.32)/.54));rgba.data[i*4+3]=Math.round(255*t*t*(3-2*t));}}
      else if(labels[i]===1)rgba.data[i*4+3]=255;
    }
    mc.putImageData(rgba,0,0);pc.globalCompositeOperation="destination-in";pc.imageSmoothingEnabled=true;pc.drawImage(maskCanvas,0,0,w,h);pc.globalCompositeOperation="source-over";
   });
   s.close();seg.current=null;
   if(pixels<30)throw Error("Could not isolate hair in this image.");
   await f.setOptions({runningMode:"VIDEO"});
   if(!current())return;
   const live=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:640},height:{ideal:480}},audio:false});
   if(!current()){live.getTracks().forEach(t=>t.stop());return;}
   stream.current=live;for(const track of live.getVideoTracks())track.addEventListener("ended",()=>{if(current()){stop();E(pick("Face tracking stopped. Try restarting.","Praćenje lica je prekinuto. Pokreni kameru ponovo.","Gesichtserkennung gestoppt. Starte die Kamera erneut."));}},{once:true});const v=video.current,c=canvas.current;
   if(!v||!c)throw Error("Camera display unavailable.");
   v.srcObject=live;await v.play();if(!current())return;
   const ctx=c.getContext("2d");if(!ctx)throw Error("Canvas unavailable.");
   try{if(meshCanvas.current)projection.current=createHairProjection(meshCanvas.current,portrait,base);}catch{projection.current=null;}
   setSpatial(Boolean(projection.current));
   A(true);L(false);
   let last=-1,lastDetect=0,previousTime=0,previous:Anchor|null=null,lastTracked=false;
   const loop=(now:number)=>{
    if(!current())return;
    try{
     if(v.readyState>=2&&v.currentTime!==last&&now-lastDetect>=42){
      lastDetect=now;
      last=v.currentTime;const vw=v.videoWidth,vh=v.videoHeight;
      if(c.width!==vw||c.height!==vh){c.width=vw;c.height=vh;}
      ctx.clearRect(0,0,vw,vh);projection.current?.clear();
      const points=f.detectForVideo(v,now).faceLandmarks[0],p=points&&anchor(points,vw,vh);
      const visible=Boolean(p&&Math.abs(p.yaw-base.yaw)<(lastTracked?.48:.40)&&Math.abs(p.pitch-base.pitch)<.38);
      if(visible!==lastTracked){lastTracked=visible;T(visible);}
      if(p&&visible){
       if(projection.current&&meshCanvas.current?.getContext("webgl")?.isContextLost()){projection.current.close();projection.current=null;setSpatial(false);}
       const smoothed=smoothAnchor(previous,p,now-previousTime);
       previous=smoothed;previousTime=now;
       const a={...smoothed,y:smoothed.y+smoothed.height*offsetRef.current/100,width:smoothed.width*sizeRef.current/100,height:smoothed.height*sizeRef.current/100};
       if(showRef.current&&projection.current){projection.current.draw(a,vw,vh);}
       else if(showRef.current){
        ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.roll);ctx.scale(a.width/base.width,a.height/base.height);ctx.rotate(-base.roll);
        // Texture is isolated from the generated photograph, not a solid cartoon wig.
        ctx.drawImage(portrait,-base.x,-base.y);ctx.restore();
       }
      }else previous=null;
     }
     frame.current=requestAnimationFrame(loop);
    }catch{stop();E(pick("Face tracking stopped. Try restarting.","Praćenje lica je prekinuto. Pokreni kameru ponovo.","Gesichtserkennung gestoppt. Starte die Kamera erneut."));}
   };
   frame.current=requestAnimationFrame(loop);
  }catch{if(current()){stop();E(pick("Camera or hair tracking could not start. Check camera permission, connection and use a clear front-facing preview.","Kamera ili praćenje kose nije pokrenuto. Proveri dozvolu, internet i jasnu fotografiju lica spreda.","Kamera oder Haarerkennung konnte nicht starten. Prüfe Berechtigung, Verbindung und Frontalfoto."));}}
 }
 return <section className="mirrorPanel"><div className="eyebrow">STYLEMUSE LAB · AR BETA</div><h3>{pick("See your look in motion","Pogledaj frizuru u pokretu","Dein Look in Bewegung")}</h3>
 <p className="privacy">{pick("Live camera preview uses the hair texture from your AI image and follows your face. Supported devices project it onto a curved 3D surface. Front and small side angles only; experimental AR, not a full 3D reconstruction. Your original hair may remain visible.","Kamera koristi teksturu kose sa AI slike i prati lice. Na podržanim uređajima projektuje je na zakrivljenu 3D površinu. Prikaz radi spreda i pod manjim uglovima; eksperimentalni AR, ne kompletan 3D model. Tvoja postojeća kosa može ostati vidljiva.","Die Kamera nutzt die Haartextur aus deinem KI-Bild und folgt deinem Gesicht. Unterstützte Geräte projizieren sie auf eine gekrümmte 3D-Fläche. Nur frontal und bei kleinen Drehungen; experimentelle AR, kein vollständiges 3D-Modell. Dein eigenes Haar kann sichtbar bleiben.")}</p>
 <div className="mirrorStage" hidden={!active&&!loading}><video ref={video} muted playsInline autoPlay/><canvas ref={canvas} hidden={spatial} style={{opacity:opacity/100}}/><canvas ref={meshCanvas} hidden={!spatial} style={{opacity:opacity/100}}/></div>
 {loading&&<p role="status">{pick("Preparing hair texture and face tracking…","Pripremam teksturu kose i praćenje lica…","Haartextur und Tracking werden vorbereitet…")}</p>}
 {active&&<p role="status" className="privacy">{tracking?pick("Tracking active","Praćenje aktivno","Tracking aktiv"):pick("Face the camera and turn only slightly.","Pogledaj pravo u kameru i blago okreni glavu.","Schau in die Kamera und drehe den Kopf nur leicht.")}</p>}
 <div className="lookActions">{active||loading?<button type="button" className="secondary" onClick={stop}>{pick("Stop camera","Isključi kameru","Kamera stoppen")}</button>:<button type="button" className="secondary" onClick={()=>void start()}>{pick("Start live camera","Pokreni kameru uživo","Live-Kamera starten")}</button>}
 {active&&<button type="button" className="secondary" aria-pressed={showHair} onClick={()=>{showRef.current=!showRef.current;S(showRef.current)}}>{showHair?pick("Show original","Prikaži original","Original anzeigen"):pick("Show hairstyle","Prikaži frizuru","Frisur anzeigen")}</button>}</div>
 {active&&<label className="mirrorOpacity">{pick("Hair overlay intensity","Jačina prikaza frizure","Stärke der Haarüberlagerung")} <input type="range" min={0} max={100} value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/><span>{opacity}%</span></label>}
 {active&&<div className="mirrorAdjust"><label className="mirrorOpacity">{extraText(lang,"Hair size")}<input type="range" min={80} max={120} value={hairSize} onChange={e=>{sizeRef.current=Number(e.target.value);setHairSize(sizeRef.current)}}/><span>{hairSize}%</span></label><label className="mirrorOpacity">{extraText(lang,"Vertical alignment")}<input type="range" min={-20} max={20} value={offset} onChange={e=>{offsetRef.current=Number(e.target.value);setOffset(offsetRef.current)}}/><span>{offset}%</span></label><button className="secondary" type="button" onClick={()=>{sizeRef.current=100;offsetRef.current=0;setHairSize(100);setOffset(0);setOpacity(100)}}>{extraText(lang,"Reset alignment")}</button></div>}{error&&<p className="error" role="alert">{error}</p>}
 <p className="privacy">{pick("Camera frames are processed on your device. Tracking models download from Google and jsDelivr. No additional image credit is used.","Kadrovi kamere obrađuju se na tvom uređaju. Modeli se preuzimaju sa Google-a i jsDelivr-a. Ne troši dodatni kredit za sliku.","Kamerabilder werden lokal verarbeitet. Modelle werden von Google und jsDelivr geladen. Kein zusätzliches Bildkontingent.")}</p></section>
}
