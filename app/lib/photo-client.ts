"use client";
export async function compressPhoto(source:Blob|string,maxSide:number,quality=0.78,maxBytes=1500000):Promise<Blob>{
 const own=typeof source!=="string",url=own?URL.createObjectURL(source):source;
 try{
  const img=new Image();
  await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(Error("Could not read this photo. Try a JPEG, PNG or WebP image."));img.src=url;});
  if(!img.naturalWidth||!img.naturalHeight)throw Error("Invalid photo.");
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("Photo processing is unavailable.");
  let scale=Math.min(1,maxSide/Math.max(img.naturalWidth,img.naturalHeight)),q=quality;
  for(let i=0;i<7;i++){
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Photo compression failed.")),"image/jpeg",q));
   if(blob.size<=maxBytes)return blob;
   q=Math.max(0.45,q-0.1);scale*=0.85;
  }
  throw Error("The photo is too large to process. Choose another photo.");
 }finally{if(own)URL.revokeObjectURL(url);}
}
export function photoDataUrl(blob:Blob):Promise<string>{
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(Error("Photo could not be saved."));reader.onerror=()=>reject(Error("Photo could not be saved."));reader.readAsDataURL(blob);});
}

export function photoWarnings(width:number,height:number,pixels:ArrayLike<number>):string[]{
 const warnings:string[]=[];
 if(Math.min(width,height)<480)warnings.push("Your photo is small. A higher-resolution photo may give a better result.");
 let count=0,dark=0,bright=0;
 for(let i=0;i+3<pixels.length;i+=4){if(pixels[i+3]<128)continue;const l=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];count++;if(l<45)dark++;if(l>235)bright++;}
 if(count&&dark/count>.65)warnings.push("This photo appears dark. Try even lighting.");
 else if(count&&bright/count>.65)warnings.push("This photo appears overexposed. Try softer lighting.");
 return warnings;
}
export async function inspectPhoto(url:string):Promise<string[]>{
 const img=new Image();img.src=url;await img.decode();
 const canvas=document.createElement("canvas"),ratio=Math.min(1,64/Math.max(img.naturalWidth,img.naturalHeight));
 canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
 const c=canvas.getContext("2d",{willReadFrequently:true});if(!c)return photoWarnings(img.naturalWidth,img.naturalHeight,[]);
 c.drawImage(img,0,0,canvas.width,canvas.height);
 return photoWarnings(img.naturalWidth,img.naturalHeight,c.getImageData(0,0,canvas.width,canvas.height).data);
}
