/**
 * Simulador IA con Gemini 2.5 Flash Image (@google/genai).
 *
 * Flujo:
 *  1. Validación — verifica que la foto del usuario contenga una pared o piso
 *     real donde se pueda aplicar material. Rechaza selfies, mascotas, vehículos, etc.
 *  2. Generación — aplica la textura del material sobre la superficie detectada
 *     manteniendo perspectiva, iluminación y proporciones originales.
 */

import { GoogleGenAI, Type } from "@google/genai";

/* ── Tipos públicos ─────────────────────────────────────────────────── */

export class ImageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageValidationError";
  }
}

export interface SimulationRequest {
  image: Buffer;
  productImageUrl: string;
  productName: string;
  surfaceType: "wall" | "floor";
}

export interface SimulationResponse {
  resultImage: Buffer;
  processingTimeMs: number;
}

/* ── Helpers ─────────────────────────────────────────────────────────── */

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY no está configurado");
  }
  return new GoogleGenAI({ apiKey });
}

async function fetchImageAsBase64(
  url: string,
): Promise<{ data: string; mimeType: string }> {
  const res = await fetch(url);
  if (!res.ok)
    throw new Error(
      `No se pudo descargar la imagen del material: ${res.status}`,
    );
  const buffer = Buffer.from(await res.arrayBuffer());
  const contentType = res.headers.get("content-type") || "image/png";
  return { data: buffer.toString("base64"), mimeType: contentType };
}

/* ── Paso 1: Validación de imagen ───────────────────────────────────── */

const VALIDATION_PROMPT = `Eres un validador de imágenes para un simulador de materiales de interiorismo (lambrín, duela, SPC, paneles decorativos).

Analiza la imagen y determina si es apta para simular la aplicación de un material de construcción en la superficie indicada.

VÁLIDA si:
- Muestra paredes, muros o superficies verticales (tipo "wall")
- Muestra pisos o superficies horizontales (tipo "floor")
- Es un interior o exterior de una construcción / edificación
- Muestra un espacio arquitectónico donde se podrían instalar paneles, lambrín, duela o SPC

INVÁLIDA si:
- Es un selfie, retrato o foto de personas sin contexto arquitectónico
- Es una foto de animales o mascotas
- Es un vehículo, carro, moto o similar
- Es comida, objetos sueltos, documentos, capturas de pantalla
- Es un paisaje natural sin ninguna construcción visible
- Es un meme, imagen abstracta o ilustración
- No contiene ninguna superficie (pared o piso) donde se pueda aplicar un material

Responde ÚNICAMENTE con JSON.`;

async function validateImage(
  ai: GoogleGenAI,
  imageBase64: string,
  mimeType: string,
  surfaceType: "wall" | "floor",
): Promise<{ valid: boolean; reason: string }> {
  const surfaceLabel = surfaceType === "wall" ? "pared(es)" : "piso(s)";

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data: imageBase64 } },
          {
            text: `${VALIDATION_PROMPT}\n\nSuperficie solicitada: ${surfaceLabel}`,
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          valid: { type: Type.BOOLEAN },
          reason: { type: Type.STRING },
        },
        required: ["valid", "reason"],
      },
    },
  });

  const text = (response.text ?? "").trim();

  try {
    return JSON.parse(text) as { valid: boolean; reason: string };
  } catch {
    console.warn("[validator] No se pudo parsear la respuesta:", text);
    return { valid: true, reason: "No se pudo validar" };
  }
}

/* ── Paso 2: Generación de imagen ───────────────────────────────────── */

async function generateMaterialImage(
  ai: GoogleGenAI,
  spaceBase64: string,
  spaceMime: string,
  material: { data: string; mimeType: string },
  productName: string,
  surfaceType: "wall" | "floor",
): Promise<Buffer> {
  const imageModels = [
    "gemini-2.5-flash-image",
    "gemini-2.0-flash-exp-image-generation",
  ] as const;
  const target =
    surfaceType === "wall"
      ? "las paredes y superficies verticales"
      : "el piso y superficies horizontales";

  let lastError: unknown;
  for (const model of imageModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType: spaceMime, data: spaceBase64 } },
              { inlineData: { mimeType: material.mimeType, data: material.data } },
              {
                text: `Eres un simulador profesional de materiales de interiorismo.

La PRIMERA imagen es la foto del espacio del cliente.
La SEGUNDA imagen es la textura/muestra del material "${productName}".

TAREA: Genera una imagen fotorrealista aplicando el material de la segunda imagen sobre ${target} del espacio de la primera imagen.

REGLAS ESTRICTAS:
- Mantén la perspectiva, iluminación y proporciones originales del espacio
- Aplica el material SOLO en ${target}; no alteres muebles, objetos ni decoración
- Respeta el patrón, color y textura del material tal como aparece en la muestra
- El resultado debe verse como una fotografía real de alta calidad
- Conserva todos los demás elementos del espacio intactos`,
              },
            ],
          },
        ],
        config: {
          responseModalities: ["IMAGE", "TEXT"],
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        if (part.inlineData?.data) {
          return Buffer.from(part.inlineData.data, "base64");
        }
      }
      throw new Error(`Gemini no generó imagen con el modelo ${model}`);
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(
    `No se pudo generar imagen con modelos disponibles de Gemini. Último error: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  );
}

/* ── API pública ─────────────────────────────────────────────────────── */

export async function generateSimulation(
  req: SimulationRequest,
): Promise<SimulationResponse> {
  const ai = getClient();
  const start = Date.now();

  const spaceBase64 = req.image.toString("base64");
  const spaceMime = "image/jpeg";

  const validation = await validateImage(
    ai,
    spaceBase64,
    spaceMime,
    req.surfaceType,
  );
  if (!validation.valid) {
    throw new ImageValidationError(validation.reason);
  }

  const material = await fetchImageAsBase64(req.productImageUrl);

  const resultImage = await generateMaterialImage(
    ai,
    spaceBase64,
    spaceMime,
    material,
    req.productName,
    req.surfaceType,
  );

  return {
    resultImage,
    processingTimeMs: Date.now() - start,
  };
}
