import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("Set GEMINI_API_KEY before running.");

const html = fs.readFileSync("public/index.html", "utf8");
const match = html.match(/const CLASSIC_PROMPTS = (\[[\s\S]*?\]);/);
if (!match) throw new Error("Could not find CLASSIC_PROMPTS in public/index.html");
const prompts = JSON.parse(match[1]);

const outDir = path.resolve("public/classic-library");
fs.mkdirSync(outDir, { recursive: true });

const ai = new GoogleGenAI({ apiKey });

for (let i = 0; i < prompts.length; i++) {
  const filename = `classic-${String(i + 1).padStart(2, "0")}.jpg`;
  const outPath = path.join(outDir, filename);
  if (fs.existsSync(outPath)) {
    console.log(`Skipping ${filename} (already exists)`);
    continue;
  }

  console.log(`Generating ${filename} (${i + 1}/${prompts.length})...`);
  const res = await ai.models.generateContent({
    model: "gemini-3.1-flash-image",
    contents: prompts[i],
    config: {
      responseModalities: ["IMAGE"],
      imageConfig: { aspectRatio: "16:9" },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_LOW_AND_ABOVE" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_LOW_AND_ABOVE" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_LOW_AND_ABOVE" }
      ]
    }
  });

  const part = res?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) {
    console.warn(`No image returned for ${filename}`);
    continue;
  }
  fs.writeFileSync(outPath, Buffer.from(part.inlineData.data, "base64"));
  await new Promise((r) => setTimeout(r, 1200));
}
console.log("Done!");
