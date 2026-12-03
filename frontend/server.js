// server.ts
import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = 3e3;
var isProduction = process.env.NODE_ENV === "production";
function createGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.post("/api/advisor", async (req, res) => {
    try {
      const body = req.body || {};
      const query = typeof body.query === "string" ? body.query.trim() : "";
      if (!query) {
        res.status(400).json({
          error: "Vui l\xF2ng nh\u1EADp m\xF4 t\u1EA3 c\xF4ng vi\u1EC7c ho\u1EB7c y\xEAu c\u1EA7u k\u1EF9 thu\u1EADt c\u1EA7n t\u01B0 v\u1EA5n."
        });
        return;
      }
      const ai = createGenAIClient();
      if (!ai) {
        res.status(503).json({
          error: "D\u1ECBch v\u1EE5 t\u01B0 v\u1EA5n AI ch\u01B0a \u0111\u01B0\u1EE3c c\u1EA5u h\xECnh kh\xF3a API tr\xEAn m\xE1y ch\u1EE7. B\u1EA1n v\u1EABn c\xF3 th\u1EC3 s\u1EED d\u1EE5ng b\u1ED9 l\u1ECDc th\xF4ng minh ho\u1EB7c g\u1ECDi Hotline 1800-6868 \u0111\u1EC3 g\u1EB7p k\u1EF9 thu\u1EADt vi\xEAn."
        });
        return;
      }
      const catalog = Array.isArray(body.catalog) ? body.catalog.slice(0, 20) : [];
      const userLevelLabel = body.userLevel === "pro" ? "Th\u1EE3 chuy\xEAn nghi\u1EC7p / Nh\xE0 th\u1EA7u c\xF4ng tr\xECnh" : body.userLevel === "diy" ? "Ng\u01B0\u1EDDi d\xF9ng gia \u0111\xECnh / T\u1EF1 s\u1EEDa ch\u1EEFa (DIY)" : "Ng\u01B0\u1EDDi m\u1EDBi b\u1EAFt \u0111\u1EA7u / Ng\u01B0\u1EDDi l\u1EDBn tu\u1ED5i c\u1EA7n m\xE1y d\u1EC5 d\xF9ng, an to\xE0n";
      const prompt = `
Kh\xE1ch h\xE0ng thu\u1ED9c nh\xF3m: ${userLevelLabel}
Nhu c\u1EA7u c\u1EA7n t\u01B0 v\u1EA5n: "${query}"

Danh m\u1EE5c thi\u1EBFt b\u1ECB hi\u1EC7n c\xF3 t\u1EA1i GPA (Gia Ph\xFAc \xC2n) Tools (ch\u1EC9 g\u1EE3i \xFD c\xE1c m\xE3 ID c\xF3 trong danh s\xE1ch n\xE0y n\u1EBFu ph\xF9 h\u1EE3p):
${JSON.stringify(catalog, null, 2)}

H\xE3y ph\xE2n t\xEDch k\u1EF9 b\xE0i to\xE1n th\u1EF1c t\u1EBF c\u1EE7a kh\xE1ch h\xE0ng (v\u1EADt li\u1EC7u l\xE0m vi\u1EC7c, t\u1EA7n su\u1EA5t s\u1EED d\u1EE5ng, y\xEAu c\u1EA7u an to\xE0n, c\xE2n n\u1EB7ng c\u1EA7m n\u1EAFm, ngu\u1ED3n pin hay \u0111i\u1EC7n 220V, ng\xE2n s\xE1ch), sau \u0111\xF3 \u0111\u01B0a ra khuy\u1EBFn ngh\u1ECB r\xF5 r\xE0ng, d\u1EC5 hi\u1EC3u cho m\u1ECDi l\u1EE9a tu\u1ED5i b\u1EB1ng ti\u1EBFng Vi\u1EC7t chu\u1EA9n x\xE1c.
`;
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction: "B\u1EA1n l\xE0 K\u1EF9 s\u01B0 tr\u01B0\u1EDFng t\u01B0 v\u1EA5n thi\u1EBFt b\u1ECB c\u01A1 kh\xED & d\u1EE5ng c\u1EE5 \u0111i\u1EC7n c\u1EA7m tay t\u1EA1i c\u1EEDa h\xE0ng GPA (Gia Ph\xFAc \xC2n) Tools. Lu\xF4n tr\u1EA3 l\u1EDDi b\u1EB1ng ti\u1EBFng Vi\u1EC7t r\xF5 r\xE0ng, m\u1EA1ch l\u1EA1c, kh\xF4ng d\xF9ng bi\u1EC7t ng\u1EEF kh\xF3 hi\u1EC3u, \u01B0u ti\xEAn an to\xE0n lao \u0111\u1ED9ng v\xE0 t\u01B0 v\u1EA5n trung th\u1EF1c theo \u0111\xFAng th\xF4ng s\u1ED1 k\u1EF9 thu\u1EADt.",
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH
          },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: "K\u1EBFt lu\u1EADn t\u01B0 v\u1EA5n ng\u1EAFn g\u1ECDn, d\u1EC5 hi\u1EC3u trong 2-3 c\xE2u d\xE0nh cho kh\xE1ch h\xE0ng."
              },
              technicalReasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "3 \u0111\u1EBFn 4 lu\u1EADn \u0111i\u1EC3m k\u1EF9 thu\u1EADt gi\u1EA3i th\xEDch l\xFD do n\xEAn ch\u1ECDn lo\u1EA1i m\xE1y/c\xF4ng su\u1EA5t n\xE0y."
              },
              safetyNotes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "2 l\u01B0u \xFD an to\xE0n v\xE0 ph\u1EE5 ki\u1EC7n b\u1EA3o h\u1ED9 c\u1EA7n thi\u1EBFt khi s\u1EED d\u1EE5ng."
              },
              recommendedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Danh s\xE1ch t\u1ED1i \u0111a 3 m\xE3 id s\u1EA3n ph\u1EA9m ph\xF9 h\u1EE3p nh\u1EA5t l\u1EA5y ch\xEDnh x\xE1c t\u1EEB danh m\u1EE5c \u0111\u1EA7u v\xE0o."
              }
            },
            required: ["summary", "technicalReasons", "safetyNotes", "recommendedIds"]
          }
        }
      });
      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json({
        summary: parsed.summary || "",
        technicalReasons: Array.isArray(parsed.technicalReasons) ? parsed.technicalReasons : [],
        safetyNotes: Array.isArray(parsed.safetyNotes) ? parsed.safetyNotes : [],
        recommendedIds: Array.isArray(parsed.recommendedIds) ? parsed.recommendedIds : []
      });
    } catch (error) {
      console.error("L\u1ED7i khi g\u1ECDi API t\u01B0 v\u1EA5n k\u1EF9 thu\u1EADt:", error);
      const message = error instanceof Error ? error.message : "Kh\xF4ng th\u1EC3 x\u1EED l\xFD y\xEAu c\u1EA7u t\u01B0 v\u1EA5n v\xE0o l\xFAc n\xE0y.";
      res.status(500).json({
        error: `H\u1EC7 th\u1ED1ng t\u01B0 v\u1EA5n AI t\u1EA1m th\u1EDDi gi\xE1n \u0111o\u1EA1n (${message}). Vui l\xF2ng th\u1EED l\u1EA1i sau ho\u1EB7c g\u1ECDi k\u1EF9 thu\u1EADt vi\xEAn 1800-6868.`
      });
    }
  });
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "van-luc-tools-storefront" });
  });
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexHtml = path.join(distPath, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Kh\xF4ng t\xECm th\u1EA5y giao di\u1EC7n \u0111\xE3 bi\xEAn d\u1ECBch.");
      }
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GPA (Gia Ph\xFAc \xC2n) Tools Storefront \u0111ang ch\u1EA1y t\u1EA1i http://localhost:${PORT}`);
  });
}
startServer();
