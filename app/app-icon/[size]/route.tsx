import {ImageResponse} from "next/og";
export async function GET(_req:Request,{params}:{params:Promise<{size:string}>}){
 const {size}=await params;
 if(!["192","512"].includes(size))return new Response(null,{status:404});
 const dimension=Number(size);
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",background:"#29212a"}}><svg width={dimension*0.78} height={dimension*0.78} viewBox="0 0 512 512"><path d="M104 320c44-12 64-58 72-109 13-84 64-120 116-120 63 0 110 52 110 110 0 83-70 113-112 145-23 18-34 40-30 65-48-28-65-76-40-122 17-31 50-43 74-65 25-23 27-60 5-78-33-28-78-2-91 46-21 81-48 122-104 128Z" fill="#eab8c8"/><path d="m385 76 9 28 29 9-29 9-9 28-9-28-28-9 28-9Z" fill="#fcf8f5"/></svg></div>,{width:dimension,height:dimension,headers:{"Cache-Control":"public,max-age=86400"}});
}
