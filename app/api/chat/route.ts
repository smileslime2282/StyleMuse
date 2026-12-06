
import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

import {logAiUsage} from "../../lib/ai-usage";
import {reserve,trustedOrigin,error} from "../../lib/access";
export const runtime = "nodejs";
export const maxDuration=60;



export async function POST(req: NextRequest) {
  try {
    if(!trustedOrigin(req))return error("Invalid request origin.",403);
    if(Number(req.headers.get("content-length")||0)>50000)return error("Message is too large.",413);
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "AI assistant is not configured." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const messages = Array.isArray(body.messages)
      ? body.messages.slice(-12)
      : [];

    const language = String(body.language || "en");

    if (
      messages.length === 0 ||
      messages.some(
        (m: any) =>
          !m ||
          !["user", "assistant"].includes(m.role) ||
          typeof m.content !== "string" ||
          m.content.length > 1000
      )
    ) {
      return NextResponse.json(
        { error: "Please send a valid message." },
        { status: 400 }
      );
    }

    if(!["en","de","sr","es","fr","it","pt","nl","pl","tr","ar","hi","ja","ko","zh"].includes(language))return error("Invalid language.",400);
    const denied=await reserve(req,"chat");if(denied)return denied;
    const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY,maxRetries:0,timeout:45000});
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",store:false,max_output_tokens:500,
      instructions: `You are StyleMuse, a friendly professional AI hairstylist. Reply in the user's language (language code: ${language}). Help with hairstyles, hair care, styling techniques and salon communication. Be practical, friendly and concise. Ask one useful follow-up question when needed. Do not identify people in photos, diagnose medical conditions, or recommend dangerous treatments.`,
      input: messages.map((m: any) => ({
        role: m.role,
        content: m.content,
      })),
    });

    logAiUsage("chat",response.model||process.env.OPENAI_MODEL||"gpt-4.1-mini",response.usage);
    const reply = response.output_text?.trim();

    if (!reply) {
      throw new Error("Empty response");
    }

    return NextResponse.json({ reply },{headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    console.error("StyleMuse chat error:", error instanceof Error?error.name:"UnknownError");

    return NextResponse.json(
      { error: "The AI stylist could not reply. Please try again." },
      { status: 500 }
    );
  }
}
