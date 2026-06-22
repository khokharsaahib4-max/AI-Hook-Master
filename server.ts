import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Standard Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// API endpoint to generate Hooks and Scripts
app.post("/api/generate", async (req: express.Request, res: express.Response) => {
  try {
    const { topic, platform, tone } = req.body;
    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: "Please enter a valid topic first, King! 👑" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
      return res.status(400).json({ error: "Gemini API Key is not configured yet, King! Please configure it in AI Studio Settings > Secrets." });
    }

    // Initialize Gemini Client lazily to prevent module-level startup crashes on missing keys
    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const platformText = platform || "TikTok";
    const toneText = tone || "Shocking";

    const systemInstruction = 
      "You are a world-class viral video strategist, copywriting maestro, and screenplay expert for short-form scroll platforms: TikTok, Instagram Reels, and YouTube Shorts. " +
      "You understand human psychology, Hook-rates, retention optimization, and call-to-actions that drive millions of views. " +
      "You speak like an energetic, engaging social media growth expert, blending relevant emojis, clear structure, and punchy phrases.";

    const prompt = 
      `Create high-converting, attention-grabbing content for ${platformText} about the topic: "${topic}" using a ${toneText} tone.\n\n` +
      `This must include exactly two main sections:\n` +
      `1. **5 Viral Hooks List**: Create 5 distinct, shocking, highly-clickable hooks tailored to this topic and platform. Each hook must be extremely brief (3 to 6 words max), packed with curiosity or massive value, followed by a brief 1-sentence strategic explanation of why it will stop the scroll.\n` +
      `2. **A 30-Second Video Script**: Provide a complete screenplay mapped out as follows:\n` +
      `   - **The Hook (0-5 seconds)**: The ultimate audio and visual opening.\n` +
      `   - **3 Mind-blowing Fast Points (5-25 seconds)**: Packed with rapid-fire value, avoiding filler word fluff.\n` +
      `   - **Call to Action (25-30 seconds)**: A highly-specific request (e.g., download, follow, share, check link) with a clear psychological reason to do it in Urdu/English street style.\n\n` +
      `Language Constraint: Write both the Hooks and the Script in a high-energy Gen-Z Urdu-English mix (Roman Urdu / English slang / Hinglish). Use expressive emojis, bold highlights, and clear formatting so it can be easily copied and read.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 1.0,
      }
    });

    res.json({ output: response.text });
  } catch (error: any) {
    console.error("Gemini API generation failed:", error);
    res.status(500).json({ error: error.message || "Something went wrong on the server, King! Pls check key configuration or try again." });
  }
});

// Integrate Vite middleware or serve static builds
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
