import OpenAI, { toFile } from "openai";
import { NextRequest, NextResponse } from "next/server";

import {reserve,trustedOrigin,error} from "../../lib/access";
export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    if(!trustedOrigin(req))return error("Invalid request origin.",403);
    if(Number(req.headers.get("content-length")||0)>3500000)return error("Photo is too large.",413);
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "AI is not connected." },
        { status: 503 }
      );
    }

    const form = await req.formData();
    const photo = form.get("photo");
    if(form.get("consent")!=="yes")return error("Photo processing consent is required.",400);
    const hairstyle = String(form.get("hairstyle") || "").trim();

    if (!(photo instanceof File) || !["image/jpeg","image/png","image/webp"].includes(photo.type)) {
      return NextResponse.json(
        { error: "Please upload a valid photo." },
        { status: 400 }
      );
    }

    if (photo.size > 3 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Photo must be smaller than 3 MB." },
        { status: 413 }
      );
    }

    if (!hairstyle || hairstyle.length > 300) {
      return NextResponse.json(
        { error: "Please select a valid hairstyle." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await photo.arrayBuffer());
    if(bytes.length<4||photo.type!=="image/jpeg"||bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)return error("Please upload a valid JPEG photo.",400);
    const denied=await reserve(req,"image");if(denied)return denied;
    const imageFile = await toFile(bytes, "photo.jpg", {
      type: photo.type,
    });

    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      maxRetries:0,timeout:105000,
    });

    const result = await client.images.edit({
      model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
      size:"1024x1024",quality:"medium",output_format:"jpeg",output_compression:75,
      image: imageFile,
      prompt: `Edit this person's photo to show this hairstyle: ${hairstyle}.

      Create a realistic virtual hairstyle try-on.
      Change only the person's hair.
      Preserve their face, facial features, expression,
      skin tone, identity, clothing and background.
      Make the hairstyle look natural and photorealistic.
      Do not add text or accessories.`,
    });

    const image = result.data?.[0]?.b64_json;

    if (!image) {
      throw new Error("No generated image returned.");
    }

    if(image.length>3800000)return error("The preview was too large. Please try again later.",502);
    return NextResponse.json({
      image: `data:image/jpeg;base64,${image}`,
    },{headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    console.error("StyleMuse try-on failed:", error instanceof Error?error.name:"UnknownError");

    return NextResponse.json(
      { error: "Virtual Try-On failed. Please try again." },
      { status: 500 }
    );
  }
}
