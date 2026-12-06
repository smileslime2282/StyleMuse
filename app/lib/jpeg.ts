// Small structural check before sending browser-compressed JPEGs to AI.
export function jpegDimensions(b:Uint8Array):{width:number;height:number}|null{
 if(b.length<12||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)return null;
 let i=2;
 while(i+4<b.length){
 if(b[i++]!==255)return null;
 while(i<b.length&&b[i]===255)i++;
 const m=b[i++];if(m===217||m===218)return null;if(m===1||m>=208&&m<=215)continue;
 if(i+1>=b.length)return null;
 const len=b[i]*256+b[i+1];if(len<2||i+len>b.length)return null;
 if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)){
 if(len<8)return null;const height=b[i+3]*256+b[i+4],width=b[i+5]*256+b[i+6];
 return width>0&&height>0&&width<=4096&&height<=4096&&width*height<=12000000?{width,height}:null;
 }
 i+=len;
 }
 return null;
}
