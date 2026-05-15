import { GoogleGenerativeAI, type EmbedContentRequest } from "@google/generative-ai";

const apiKey =
  process.env.GEMINI_API_KEY ??
  process.env.GOOGLE_GEMINI_API_KEY ??
  process.env.GOOGLE_GENAI_API_KEY;

if (!apiKey && process.env.NODE_ENV === "production") {
  throw new Error(
    "Gemini API key is not set (expected GEMINI_API_KEY, GOOGLE_GEMINI_API_KEY, or GOOGLE_GENAI_API_KEY)",
  );
}

export function hasGeminiKey(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY ??
      process.env.GOOGLE_GEMINI_API_KEY ??
      process.env.GOOGLE_GENAI_API_KEY,
  );
}

export const genAI = new GoogleGenerativeAI(apiKey ?? "");

export const geminiPro = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
  generationConfig: {
    temperature: 0.2,
    topP: 0.9,
    maxOutputTokens: 8192,
    responseMimeType: "application/json",
  },
});

export const EMBED_DIM = 768;

export const geminiEmbed = genAI.getGenerativeModel({
  model: "gemini-embedding-001",
});

export async function embedText(text: string): Promise<number[]> {
  const request: EmbedContentRequest = {
    content: { role: "user", parts: [{ text }] },
  };
  (request as EmbedContentRequest & { outputDimensionality: number }).outputDimensionality = EMBED_DIM;
  const result = await geminiEmbed.embedContent(request);
  return result.embedding.values;
}
