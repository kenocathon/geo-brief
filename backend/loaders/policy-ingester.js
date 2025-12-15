// backend/loaders/policy-ingester.js

import { DirectoryLoader } from "@langchain/classic/document_loaders/fs/directory";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { OpenAIEmbeddings } from "@langchain/openai";
import { indexSRIDocument } from "../indexing/sri-template.js";
import { indexSafeWayDocument } from "../indexing/safe-way-template.js";
import { indexOperatingManualDocument } from "../indexing/operating-rules-template.js";

const embeddings = new OpenAIEmbeddings({
  apiKey: process.env.OPENAI_API_KEY,
  model: "text-embedding-3-large",
});

export async function createPolicyRetriever(directory = "../policies") {
  console.log("Loading and ingesting policy documents...");

  const loader = new DirectoryLoader(directory, {
    ".pdf": (path) => new PDFLoader(path, { splitPages: true }),
  });

  const rawDocs = await loader.load();
  console.log(`Loaded ${rawDocs.length} raw pages.`);

  // Group documents by source filename
  const docsBySource = rawDocs.reduce((acc, doc) => {
    const fileName = doc.metadata.source
      .split("/")
      .pop()
      .replace(/\.[^/.]+$/, "");

    if (!acc[fileName]) acc[fileName] = [];
    acc[fileName].push(doc);
    return acc;
  }, {});

  console.log(
    `Grouped into ${Object.keys(docsBySource).join(", ")} source documents.`
  );

  // Process each source with its dedicated splitter template
  const indexingTasks = Object.entries(docsBySource).map(
    async ([fileName, sourceDocs]) => {
      let enhancedChunks;

      const lowerName = fileName.toLowerCase();

      if (lowerName.includes("sri") || lowerName.includes("signal rules")) {
        console.log(`Applying SRI template to ${fileName}...`);
        enhancedChunks = await indexSRIDocument(sourceDocs);
      } else if (lowerName.includes("safe way")) {
        console.log(`Applying Safe Way template to ${fileName}...`);
        enhancedChunks = await indexSafeWayDocument(sourceDocs);
      } else if (lowerName.includes("operating manual")) {
        console.log(`Applying Operating Manual template to ${fileName}...`);
        enhancedChunks = await indexOperatingManualDocument(sourceDocs);
      } else {
        console.log(`Using fallback processing for ${fileName}`);
        // Minimal enhancement for unknown documents
        enhancedChunks = sourceDocs.map((doc) => ({
          ...doc,
          metadata: {
            ...doc.metadata,
            source: fileName,
            document_type: "generic",
          },
        }));
      }

      return enhancedChunks;
    }
  );

  // Run all indexing in parallel
  const results = await Promise.all(indexingTasks);
  const allEnhancedChunks = results.flat();

  console.log(`Total enhanced chunks: ${allEnhancedChunks.length}`);

  // Ingest into vector store
  const vectorStore = new MemoryVectorStore(embeddings);
  await vectorStore.addDocuments(allEnhancedChunks);

  console.log("Policy knowledge base fully ingested and ready!");

  console.log("Policy retriever ready!");
  return vectorStore.asRetriever({ k: 8 }); // Increased k for better test recall
}
