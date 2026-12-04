import {NextRequest,NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 const headers={"Cache-Control":"no-store"};
 const reply=(premium:boolean)=>NextResponse.json({premium,test:true},{headers});
 const token=req.cookies.get("sm_session")?.value;
 const url=process.env.SUPABASE_URL, anon=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY, key=process.env.STRIPE_SECRET_KEY,price=process.env.STRIPE_PRICE_ID;
 if(process.env.VERCEL_ENV!=="preview"||!token||!url||!anon||!key?.startsWith("sk_test_")||!price)return reply(false);
 try{
 const auth=await fetch(url+"/auth/v1/user",{headers:{apikey:anon,Authorization:"Bearer "+token},cache:"no-store"});
 if(!auth.ok)return reply(false);
 const user=await auth.json();
 if(typeof user.id!=="string"||!/^[a-f0-9-]{36}$/i.test(user.id))return reply(false);
 const query=new URLSearchParams({query:"metadata['stylemuse_user_id']:'"+user.id+"'",limit:"100"});
 const r=await fetch("https://api.stripe.com/v1/subscriptions/search?"+query,{headers:{Authorization:"Bearer "+key},cache:"no-store"});
 if(!r.ok)return NextResponse.json({error:"Membership check unavailable."},{status:503,headers});
 const data=await r.json();
 return reply(Array.isArray(data.data)&&data.data.some((s:any)=>s.livemode===false&&s.metadata?.stylemuse_user_id===user.id&&s.status==="active"&&s.items?.data?.some((i:any)=>i.price?.id===price)));
 }catch{return NextResponse.json({error:"Membership check unavailable."},{status:503,headers});}
}
