// agent.js

import { createAgent } from "langchain";
import { ChatOpenAI } from "@langchain/openai";
import { createPolicyRetriever } from "../loaders/policy-ingester.js";
import { createPolicyLookupTool } from "../tools/policy-lookup.js";
import { jobBriefPrompt as systemPrompt } from "../prompts/job-brief.js";
import dotenv from "dotenv";

dotenv.config();

// Initialize policy retriever and tool
const POLICIES_DIR = "././policies";

const model = new ChatOpenAI({
  model: "gpt-4o",
  temperature: 0.1,
  apiKey: process.env.OPENAI_API_KEY,
  maxTokens: 3000,
  timeout: 60000,
});

let agent;

(async () => {
  const retriever = await createPolicyRetriever(POLICIES_DIR);
  const policyLookupTool = createPolicyLookupTool(retriever);

  agent = createAgent({
    model,
    tools: [policyLookupTool],
    systemPrompt, // Main agent prompt that outlines behavior
  });
  console.log("Agent initialized with job briefing prompt.");
})();

// === Chat Handler ===
export async function handleChat(messages) {
  try {
    const plainMessages = messages.map((msg) => ({
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content,
    }));

    const result = await agent.invoke({ messages: plainMessages });

    // DEBUG: Remove this later
    console.log("Raw agent result:", JSON.stringify(result, null, 2));

    // createAgent returns { messages: [...] } with the full updated history
    if (result && result.messages && Array.isArray(result.messages)) {
      const lastMessage = result.messages[result.messages.length - 1];

      if (lastMessage && lastMessage.content) {
        if (typeof lastMessage.content === "string") {
          return lastMessage.content.trim();
        }
        if (Array.isArray(lastMessage.content)) {
          return lastMessage.content
            .map((block) =>
              typeof block === "string" ? block : block.text || ""
            )
            .join("\n")
            .trim();
        }
      }
    }

    // Fallback if structure is unexpected
    if (typeof result === "string") return result.trim();
    if (result && result.content) {
      if (typeof result.content === "string") return result.content.trim();
      if (Array.isArray(result.content)) {
        return result.content
          .map((item) => (typeof item === "string" ? item : item.text || ""))
          .join("\n")
          .trim();
      }
    }

    return "Sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("Agent invoke error:", error);
    return "Sorry, something went wrong. Please try again.";
  }
}
