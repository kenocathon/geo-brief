// server.js

import express from "express";
import cors from "cors";
import { handleChat } from "./agents/job-brief.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Allows frontend (e.g., localhost:5173) to connect
app.use(express.json({ limit: "10mb" })); // Support larger messages (e.g., images later)

// In-memory session store (for testing — each sessionId has its own history)
// In production, use Redis, database, or JWT-based user ID
const sessions = new Map(); // sessionId → array of messages

app.post("/chat", async (req, res) => {
  try {
    const { message, sessionId = "default" } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    let history = sessions.get(sessionId) || [];

    history.push({ role: "user", content: message });

    const aiResponse = await handleChat(history);

    history.push({ role: "assistant", content: aiResponse });

    sessions.set(sessionId, history);

    // Always return 200 with this format — even for fallback messages
    res.json({
      response: aiResponse,
      sessionId,
    });
  } catch (error) {
    console.error("Chat error:", error);
    // Only here do we return an actual error
    res.status(500).json({
      error: "Internal server error",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

// Health check
app.get("/", (req, res) => {
  res.json({
    status: "Geo Brief Copilot server running",
    date: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(
    `POST to /chat with { "message": "Hi", "sessionId": "user123" } to test`
  );
});
