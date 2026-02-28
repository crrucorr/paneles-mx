import { put, del } from "@vercel/blob";

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function uploadImage(
  formData: FormData,
  key = "file"
): Promise<{ url: string }> {
  const file = formData.get(key) as File | null;
  if (!file) throw new Error("No file provided");

  if (file.size > MAX_SIZE) throw new Error("Archivo mayor a 5MB");
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Solo se permiten JPEG, PNG o WebP");
  }

  const blob = await put(`products/${Date.now()}-${file.name}`, file, {
    access: "public",
  });
  return { url: blob.url };
}

export async function deleteBlob(url: string): Promise<void> {
  await del(url);
}

/** Sube un buffer (ej. imagen generada por IA) a Vercel Blob. */
export async function uploadBuffer(
  pathname: string,
  buffer: Buffer,
  contentType = "image/png"
): Promise<{ url: string }> {
  const blob = await put(pathname, buffer, {
    access: "public",
    contentType,
  });
  return { url: blob.url };
}
