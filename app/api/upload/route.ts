import { NextResponse } from "next/server";
import { uploadImage } from "@/lib/upload";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const { url } = await uploadImage(formData);
    return NextResponse.json({ url });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al subir";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
