// backend/indexing-templates/safe-way-template.js

import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const SAFE_WAY_SPLITTER_CONFIG = {
  chunkSize: 1800,
  chunkOverlap: 400,
  separators: [
    "\n\n",
    "\n",
    "2100.", // Keep 2100.x sections together
    "2502.", // PPE chart section
    "Chapter ",
    "Section ",
    ". ",
    " ",
    "",
  ],
};

// Patterns
const SECTION_HEADER_PATTERN = /^(2100\.[0-9]+|2502\.[0-9]+)\s+(.+)$/im;
const PPE_CHART_HEADER =
  /Engineering Personal Protective Equipment \(PPE\) Chart/i;
const CHAPTER_PATTERN = /Chapter\s+([0-9]+)\s+[–-]\s+(.+)$/i;

export async function indexSafeWayDocument(docs) {
  const splitter = new RecursiveCharacterTextSplitter(SAFE_WAY_SPLITTER_CONFIG);
  let chunks = await splitter.splitDocuments(docs);

  chunks = chunks.map((doc) => {
    const content = doc.pageContent.trim();
    let metadata = {
      ...doc.metadata,
      document_type: "safe_way",
      source: "Safe Way",
      chapter: null,
      chapter_title: null,
      section: null,
      section_title: null,
      is_fouling_rule: false,
      is_ppe_chart: false,
    };

    // Extract Chapter
    const chapterMatch = content.match(CHAPTER_PATTERN);
    if (chapterMatch) {
      metadata.chapter = chapterMatch[1].trim();
      metadata.chapter_title = chapterMatch[2].trim();
    }

    // Extract Section (2100.x or 2502.x)
    const sectionMatch = content.match(SECTION_HEADER_PATTERN);
    if (sectionMatch) {
      metadata.section = sectionMatch[1].trim(); // "2100.1", "2502.1"
      metadata.section_title = sectionMatch[2].trim();
    }

    // Flag critical fouling rules (2100.1 to 2100.7)
    if (metadata.section && /^2100\.[1-7]$/.test(metadata.section)) {
      metadata.is_fouling_rule = true;
    }

    // Flag the PPE Chart
    if (PPE_CHART_HEADER.test(content)) {
      metadata.is_ppe_chart = true;
      metadata.section = "2502"; // Group under PPE section
      metadata.section_title =
        "Engineering Personal Protective Equipment (PPE) Chart";
    }

    return {
      ...doc,
      metadata,
    };
  });

  return chunks;
}
