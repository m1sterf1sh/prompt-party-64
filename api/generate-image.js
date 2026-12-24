import { GoogleGenAI } from "@google/genai";

export async function POST(request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "GEMINI_API_KEY is not configured on the server" },
        { status: 500 }
      );
    }

    const { prompt, aspectRatio = "16:9" } = await request.json();
    if (!prompt || typeof prompt !== "string") {
      return Response.json({ error: "Missing prompt" }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-image",
      contents: prompt,
      config: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio },
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_LOW_AND_ABOVE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_LOW_AND_ABOVE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_LOW_AND_ABOVE" }
        ]
      }
    });

    const candidate = response?.candidates?.[0];
    if (candidate?.finishReason === "SAFETY") {
      return Response.json(
        { error: "Prompt or image was blocked by safety filters." },
        { status: 400 }
      );
    }

    const parts = candidate?.content?.parts || [];
    const imagePart = parts.find((p) => p.inlineData?.data);
    if (!imagePart) {
      return Response.json({ error: "No image returned by Gemini" }, { status: 502 });
    }

    const mime = imagePart.inlineData.mimeType || "image/png";
    return Response.json({
      imageUrl: `data:${mime};base64,${imagePart.inlineData.data}`
    });
  } catch (err) {
    const status = err?.status === 429 ? 429 : 500;
    return Response.json(
      { error: err?.message || "Image generation failed" },
      { status }
    );
  }
}
