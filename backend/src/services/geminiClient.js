import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";

let ai;

async function ask(model, { system, prompt, schema, timeoutMs }) {
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      responseJsonSchema: schema,
      // These tasks need little reasoning, and waiting is what users notice.
      ...(model.startsWith("gemini-3") && { thinkingConfig: { thinkingLevel: "low" } }),
      abortSignal: AbortSignal.timeout(timeoutMs),
    },
  });
  return JSON.parse(response.text);
}

// One request that must answer in the given JSON shape. Returns the parsed object.
export async function generateJson({ timeoutMs = 15000, ...request }) {
  if (!env.geminiApiKey) throw new Error("GEMINI_API_KEY is not set.");
  ai ??= new GoogleGenAI({ apiKey: env.geminiApiKey, apiVersion: "v1beta" });

  try {
    return await ask(env.geminiModel, { ...request, timeoutMs });
  } catch (error) {
    // The newest model is sometimes overloaded or slow.
    if (env.geminiFallbackModel === env.geminiModel) throw error;
    console.error(`${env.geminiModel} failed, using ${env.geminiFallbackModel}:`, String(error.message).slice(0, 200));
    return ask(env.geminiFallbackModel, { ...request, timeoutMs });
  }
}
