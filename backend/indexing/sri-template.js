// backend/indexing-templates/sri-template.js

import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const TEST_HEADER_PATTERN = /^Test\s+([A-Za-z0-9.]+)\s+(.+?)(?:\r?\n|$)/im;
const FRA_RULE_PATTERN = /FRA RULE:\s*([\d.]+(?:\s+and\s+[\d.]+)?)/i;

const PURPOSE_START = "Purpose";
const INSPECTION_START = "Inspection";
const PROCEDURE_START = "Procedure - Corrective Action"; // Adjust if your PDF uses "Procedure" exactly

const SRI_SPLITTER_CONFIG = {
  chunkSize: 1500,
  chunkOverlap: 300,
  separators: [
    "\n\n",
    "\n",
    "Purpose",
    "Inspection",
    "Procedure - Corrective Action",
    "Procedure",
    "TEST",
    "Test ",
    "FRA RULE:",
    ". ",
    " ",
    "",
  ],
};

export async function indexSRIDocument(docs) {
  // Use SRI-specific splitter
  const splitter = new RecursiveCharacterTextSplitter(SRI_SPLITTER_CONFIG);
  let chunks = await splitter.splitDocuments(docs);

  // Enhance each chunk with structured SRI metadata
  chunks = chunks.map((doc) => {
    const content = doc.pageContent.trim();
    let metadata = {
      ...doc.metadata,
      document_type: "SR&I",
      source: "SR&I", // or keep original filename if preferred
    };

    // Extract Test ID and Title
    const headerMatch = content.match(TEST_HEADER_PATTERN);
    if (headerMatch) {
      metadata.test_id = headerMatch[1].trim(); // "A", "2.0", "25.0"
      metadata.test_title = headerMatch[2].trim() || `Test ${metadata.test_id}`;
    } else {
      metadata.test_title = "Untitled Test";
    }

    // Extract FRA Rules
    const fraMatch = content.match(FRA_RULE_PATTERN);
    if (fraMatch) {
      metadata.fra_rules = fraMatch[1]
        .split(/\s+and\s+|\s*,\s*/)
        .map((r) => r.trim())
        .filter(Boolean);
    }

    // Extract Purpose
    const purposeIndex = content.indexOf(PURPOSE_START);
    if (purposeIndex !== -1) {
      let purposeText = content
        .slice(purposeIndex + PURPOSE_START.length)
        .trim();

      // Find the earliest next section to end Purpose
      const inspectionIndex = content.indexOf(INSPECTION_START, purposeIndex);
      const procedureIndex = content.indexOf(PROCEDURE_START, purposeIndex);
      const nextIndex = Math.min(
        inspectionIndex !== -1 ? inspectionIndex : Infinity,
        procedureIndex !== -1 ? procedureIndex : Infinity
      );

      const endIndex = nextIndex === Infinity ? content.length : nextIndex;

      metadata.purpose = purposeText
        .slice(0, endIndex - purposeIndex - PURPOSE_START.length)
        .trim();
    }

    metadata.has_test_structure = !!metadata.test_id;

    return {
      ...doc,
      metadata,
    };
  });

  return chunks;
}
