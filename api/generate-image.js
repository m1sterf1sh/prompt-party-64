import { GoogleGenAI } from "@google/genai";

// Automatically reads process.env.GEMINI_API_KEY in Vercel
const ai = new GoogleGenAI({});

export async function POST(request) {
  try {
    const body = await request.json();
    const prompt = (body?.prompt || "").trim();
    const aspectRatio = body?.aspectRatio || "1:1";

    if (!prompt) {
      return Response.json({ error: "Missing prompt" }, { status: 400 });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-image",
      contents: prompt,
      config: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio }
      }
    });

    const parts = response.candidates?.[0]?.content?.parts || [];
    const imagePart = parts.find((p) => p.inlineData?.data);

    if (!imagePart) {
      return Response.json(
        { error: "No image returned by model" },
        { status: 502 }
      );
    }

    const { mimeType, data } = imagePart.inlineData;
    return Response.json({
      imageUrl: `data:${mimeType || "image/png"};base64,${data}`
    });
  } catch (err) {
    console.error("Image generation error:", err);
    return Response.json(
      { error: err.message || "Image generation failed" },
      { status: 500 }
    );
  }
}
