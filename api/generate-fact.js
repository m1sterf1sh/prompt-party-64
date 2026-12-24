import { GoogleGenAI } from "@google/genai";

export async function POST(request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "GEMINI_API_KEY is not configured" }, { status: 500 });
    }

    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== "string") {
      return Response.json({ error: "Missing prompt" }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Give one short, surprising, family-friendly fun fact (1 sentence, under 24 words) loosely related to the main subject of this image prompt. Return only the fact with no intro:\n\n"${prompt.slice(0, 200)}"`,
      config: {
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_LOW_AND_ABOVE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_LOW_AND_ABOVE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_LOW_AND_ABOVE" }
        ]
      }
    });

    const fact = (response?.text || "").trim().replace(/^["']|["']$/g, "");
    if (!fact) {
      return Response.json({ error: "No fact returned" }, { status: 502 });
    }

    return Response.json({ fact });
  } catch (err) {
    return Response.json({ error: err?.message || "Fact generation failed" }, { status: 500 });
  }
}
