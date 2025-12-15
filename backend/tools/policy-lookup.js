// backend/tools/policy-lookup.js

import { tool } from "langchain";

export function createPolicyLookupTool(retriever) {
  return tool(
    async ({ query }) => {
      if (!retriever) {
        return "Policy database not ready yet.";
      }
      const docs = await retriever.invoke(query);
      if (docs.length === 0) return "No relevant policy sections found.";

      return docs
        .map(
          (doc) =>
            `Source: ${doc.metadata.source}\nRule/Section: ${
              doc.metadata.rule || "N/A"
            }\nContent: ${doc.pageContent.trim()}`
        )
        .join("\n\n---\n\n");
    },
    {
      name: "lookup_csx_policy",
      description:
        "Search CSX policy documents for rules, hazards, procedures. Always use when citing rules.",
      schema: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
      },
    }
  );
}
