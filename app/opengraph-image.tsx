import {ImageResponse} from "next/og";
export const alt="StyleMuse — Find your next hairstyle";
export const size={width:1200,height:630};
export const contentType="image/png";
export default function Image(){return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"center",padding:80,background:"#151310",color:"#f7efe0",border:"18px solid #b89a5f"}}><div style={{display:"flex",fontSize:42,color:"#dbbb78",letterSpacing:6}}>STYLEMUSE ✦</div><div style={{display:"flex",fontSize:80,fontWeight:700,lineHeight:1.05,marginTop:30}}>Find your next look.</div><div style={{display:"flex",fontSize:33,color:"#d1c5af",marginTop:28}}>AI hairstyle recommendations · Photo try-on</div><div style={{display:"flex",fontSize:25,color:"#dbbb78",marginTop:50}}>getstylemuse.app</div></div>,size);}
