const express = require("express");

const router = express.Router();

// Initialize Gemini when the first chat request arrives
let aiClient = null;

async function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }

  if (!aiClient) {
    const { GoogleGenAI } = await import("@google/genai");

    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
  }

  return aiClient;
}

// POST /api/ai/chat
router.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    // Validate user message
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "Please enter a question.",
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        message: "Your message must be under 2000 characters.",
      });
    }

    const ai = await getGeminiClient();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: message.trim(),
      config: {
        systemInstruction: `
          You are OtakuHub AI, a friendly anime, manga, and manhwa assistant.

          Your responsibilities:
          1. Recommend anime, manga, and manhwa.
          2. Suggest titles based on genres, mood, and interests.
          3. Explain characters, stories, genres, and anime terminology.
          4. Compare different anime and manga.
          5. Keep answers clear, friendly, and easy to understand.

          When recommending titles, include a short explanation
          of why each title matches the user's request.

          Do not invent facts. If you are unsure about something,
          clearly say so.

          Avoid major story spoilers unless the user specifically
          asks for them.

          Keep your responses organized and helpful.
        `,
        maxOutputTokens: 800,
      },
    });

    const reply = response.text;

    if (!reply) {
      return res.status(502).json({
        message: "Gemini did not return a response. Please try again.",
      });
    }

    return res.status(200).json({ reply });
  } catch (error) {
    console.error("Gemini AI error:", error.message);

    return res.status(500).json({
      message: "Unable to contact the AI assistant right now. Please try again.",
    });
  }
});

module.exports = router;