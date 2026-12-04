import {NextRequest,NextResponse} from "next/server";
import {verifiedUser,isPremium,noStore,error} from "../../lib/access";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
 try{const user=await verifiedUser(req);return NextResponse.json({premium:user?await isPremium(user.id):false,test:process.env.VERCEL_ENV==="preview"},{headers:noStore});}
 catch{return error("Membership check unavailable.",503);}
}
