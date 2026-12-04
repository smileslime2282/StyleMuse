import {NextRequest,NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {verifiedUser,isPremium,trustedOrigin,noStore,error} from "../../lib/access";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const uuid=/^[a-f0-9-]{36}$/i;
async function context(req:NextRequest){
 const user=await verifiedUser(req);
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!user)return {failure:error("Please sign in first.",401)} as const;
 if(!url||!key)return {failure:error("Private gallery unavailable.",503)} as const;
 const env=process.env.VERCEL_ENV==="preview"?"preview":"production";
 const headers={apikey:key,Authorization:"Bearer "+key};
 const query=(id?:string)=>url+"/rest/v1/sm_looks?"+new URLSearchParams({environment:"eq."+env,user_id:"eq."+user.id,...(id?{id:"eq."+id}:{})});
 const object=(id:string)=>url+"/storage/v1/object/stylemuse-private-looks/"+env+"/"+user.id+"/"+id+".jpg";
 const privateObject=(id:string)=>url+"/storage/v1/object/authenticated/stylemuse-private-looks/"+env+"/"+user.id+"/"+id+".jpg";
 return {user,url,env,headers,query,object,privateObject} as const;
}
export async function GET(req:NextRequest){
 try{
 const c=await context(req);if("failure" in c)return c.failure!;
 const id=req.nextUrl.searchParams.get("id");
 if(id&&!uuid.test(id))return error("Invalid look.",400);
 const rows=await fetch(c.query(id||undefined)+"&select=id,name,created_at&order=created_at.desc&limit=10",{headers:c.headers,cache:"no-store"});
 if(!rows.ok)return error("Private gallery unavailable.",503);
 const list=await rows.json();
 if(!id)return NextResponse.json({looks:list},{headers:noStore});
 if(!Array.isArray(list)||list.length!==1)return error("Look not found.",404);
 const file=await fetch(c.privateObject(id),{headers:c.headers,cache:"no-store"});
 if(!file.ok)return error("Look unavailable.",404);
 return new NextResponse(await file.arrayBuffer(),{headers:{...noStore,"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff"}});
 }catch{return error("Private gallery unavailable.",503);}
}
export async function POST(req:NextRequest){
 if(!trustedOrigin(req))return error("Invalid request origin.",403);
 try{
 const c=await context(req);if("failure" in c)return c.failure!;
 if(!await isPremium(c.user.id))return error("Cloud saving requires a verified Premium subscription.",403);
 if(Number(req.headers.get("content-length")||0)>750000)return error("Image too large.",413);
 const {name,image}=await req.json();
 if(typeof name!=="string"||!name.trim()||name.trim().length>120||typeof image!=="string"||image.length>670000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))return error("Invalid JPEG preview.",400);
 const bytes=Buffer.from(image.slice("data:image/jpeg;base64,".length),"base64");
 if(bytes.length>500000||bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)return error("Invalid JPEG preview.",400);
 const id=randomUUID();
 const reserve=await fetch(c.url+"/rest/v1/rpc/sm_add_look",{method:"POST",headers:{...c.headers,"Content-Type":"application/json"},body:JSON.stringify({p_env:c.env,p_user:c.user.id,p_id:id,p_name:name.trim()}),cache:"no-store"});
 if(!reserve.ok)return error("Private gallery unavailable.",503);
 if(await reserve.json()!==true)return error("Your cloud gallery is full.",409);
 try{
 const upload=await fetch(c.object(id),{method:"POST",headers:{...c.headers,"Content-Type":"image/jpeg","x-upsert":"false"},body:new Uint8Array(bytes),cache:"no-store"});
 if(!upload.ok)throw Error("Upload failed");
 }catch{
 // Clean up any partial object and its reserved row.
 await fetch(c.object(id),{method:"DELETE",headers:c.headers}).catch(()=>{});
 await fetch(c.query(id),{method:"DELETE",headers:c.headers}).catch(()=>{});
 return error("Could not save your look.",502);
 }
 return NextResponse.json({ok:true,id},{status:201,headers:noStore});
 }catch{return error("Private gallery unavailable.",503);}
}
export async function DELETE(req:NextRequest){
 if(!trustedOrigin(req))return error("Invalid request origin.",403);
 try{
 const c=await context(req);if("failure" in c)return c.failure!;
 const id=req.nextUrl.searchParams.get("id");
 if(!id||!uuid.test(id))return error("Invalid look.",400);
 const row=await fetch(c.query(id)+"&select=id",{headers:c.headers,cache:"no-store"});
 if(!row.ok)return error("Private gallery unavailable.",503);
 if((await row.json()).length!==1)return error("Look not found.",404);
 const removed=await fetch(c.object(id),{method:"DELETE",headers:c.headers});
 if(!removed.ok&&removed.status!==404)return error("Could not remove your look.",502);
 const deleted=await fetch(c.query(id),{method:"DELETE",headers:c.headers});
 if(!deleted.ok)return error("Could not update your gallery. Retry deletion.",502);
 return NextResponse.json({ok:true},{headers:noStore});
 }catch{return error("Private gallery unavailable.",503);}
}
