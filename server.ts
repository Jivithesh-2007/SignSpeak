import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser with 10MB limit to handle base64 webcam frames
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Lazy initializer for Gemini
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey === "") {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API endpoint for translating webcam frames using Gemini API
app.post("/api/translate-frame", async (req, res) => {
  try {
    const { image, forceMock } = req.body;
    if (!image) {
      return res.status(400).json({ error: "Missing image in request body" });
    }

    // Clean base64 string
    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");

    const client = getGeminiClient();
    if (forceMock || !client) {
      // Simulator mode: If forced mock or no authentic API key is configured, return mock predictions
      // This ensures the live preview is highly interactive and never crashes,
      // showing random letters or words to guide how to use the app.
      const mockLabels = ["A", "B", "C", "D", "E", "HELLO", "THANK YOU", "PLEASE", "YES", "NO"];
      const randomIndex = Math.floor(Math.random() * mockLabels.length);
      const isHand = Math.random() > 0.15; // 85% chance hand detected in simulator

      const pLabel = isHand ? mockLabels[randomIndex] : null;
      const isL = pLabel && pLabel.length === 1;

      return res.json({
        hand_detected: isHand,
        both_hands_detected: isHand && Math.random() > 0.7,
        predicted_label: pLabel,
        confidence: isHand ? parseFloat((0.8 + Math.random() * 0.18).toFixed(2)) : 0.0,
        letter_prediction: isL ? pLabel : null,
        word_prediction: pLabel && !isL ? pLabel : null,
        simulator: true,
        message: forceMock 
          ? "Mock Engine active (No key needed. Rate safe)."
          : "Simulator mode active. Add GEMINI_API_KEY to Secrets for real-time AI recognition."
      });
    }

    // Prepare content for Gemini
    const imagePart = {
      inlineData: {
        mimeType: "image/jpeg",
        data: base64Data,
      },
    };

    const textPart = {
      text: `You are an expert Indian Sign Language (ISL) interpreter and gesture classifier.
Analyze the provided webcam frame to detect any hand gestures.
Determine if there are hands in the frame. If hands are present, classify the hand gesture into one of these ISL classes:
- Fingerspelling alphabet: Letters A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U, V, W, X, Y, Z
- Numbers: 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
- Common ISL words: HELLO, THANK YOU, PLEASE, SORRY, YES, NO, HELP, GOOD, BAD, WATER, FOOD, HOME, NAME, WHERE, WHAT, HOW, I/ME, YOU, WE, COME, GO
- Special control gestures:
  * SPACE (closed fist) -> space / completed word state
  * DELETE (thumbs down) -> deletes last letter or backspace
  * SPEAK (two hands open) -> speaks the accumulated/finished sentence
  * CLEAR (waving both hands) -> resets and clears the text completely

Format the output strictly as a JSON object with the following fields:
{
  "hand_detected": boolean,
  "both_hands_detected": boolean,
  "predicted_label": string | null (exact class string as listed above or null if none),
  "confidence": number (float between 0.0 and 1.0 representing confidence),
  "letter_prediction": string | null (the single letter "A"-"Z" if it's fingerspelling, else null),
  "word_prediction": string | null (the word string e.g. "HELLO" if it's a word sign, else null)
}

Ensure the output is valid JSON, do not wrap in markdown three tick block, return only the plain JSON representation.`,
    };

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json",
      },
    });

    const resultText = response.text ? response.text.trim() : "{}";
    const data = JSON.parse(resultText);

    return res.json({
      ...data,
      simulator: false,
      quota_exceeded: false
    });

  } catch (error: any) {
    console.error("Frame translation error:", error);
    
    // Check if error is related to rate limiting (429), quota, or API key issues
    const errorStr = String(error.message || error);
    const isQuotaError = errorStr.includes("429") || 
                         errorStr.toLowerCase().includes("quota") || 
                         errorStr.includes("RESOURCE_EXHAUSTED") ||
                         errorStr.toLowerCase().includes("limit");
    
    // Return simulator mode fallback to prevent client-side crashing or blank state
    const mockLabels = ["A", "B", "C", "D", "E", "HELLO", "THANK YOU", "PLEASE", "YES", "NO"];
    const randomIndex = Math.floor(Math.random() * mockLabels.length);
    const isHand = Math.random() > 0.15;

    const pLabel = isHand ? mockLabels[randomIndex] : null;
    const isL = pLabel && pLabel.length === 1;

    return res.json({
      hand_detected: isHand,
      both_hands_detected: isHand && Math.random() > 0.7,
      predicted_label: pLabel,
      confidence: isHand ? parseFloat((0.8 + Math.random() * 0.18).toFixed(2)) : 0.0,
      letter_prediction: isL ? pLabel : null,
      word_prediction: pLabel && !isL ? pLabel : null,
      simulator: true,
      quota_exceeded: isQuotaError,
      message: isQuotaError 
        ? "Gemini rate limit reached (Max 5 req/min). Simulator fallback active."
        : `API error client fallback: ${errorStr}`
    });
  }
});

// Serve frontend assets and hook up Vite middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
