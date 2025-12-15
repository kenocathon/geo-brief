// backend/indexing-templates/operating-manual-template.js

import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const OM_SPLITTER_CONFIG = {
  chunkSize: 1800,
  chunkOverlap: 400,
  separators: [
    "\n\n",
    "\n",
    "Rule ",
    ". ",
    "Definition:",
    "Exception:",
    "Note:",
    "Figure",
    "Diagram",
    ". ",
    " ",
    "",
  ],
};

const RULE_HEADER_PATTERN = /^Rule\s+([0-9]+(?:\.[0-9]+)?)\s+(.+)$/im;

export async function indexOperatingManualDocument(docs) {
  const splitter = new RecursiveCharacterTextSplitter(OM_SPLITTER_CONFIG);
  let chunks = await splitter.splitDocuments(docs);

  chunks = chunks.map((doc) => {
    const content = doc.pageContent.trim();
    let metadata = {
      ...doc.metadata,
      document_type: "operating_manual",
      source: "CSX Operating Manual 2023",
      rule_number: null,
      rule_title: null,
      is_on_track_protection: false,
      is_job_briefing: false,
      is_ec1_rule: false,
      is_conditional_stop: false,
      is_itd_taw_coord: false,
      is_ote_rule: false,
      is_adjacent_track_safety: false,
      is_working_limits: false,
      is_crossing_malfunction: false,
      is_crossing_protection: false,
      is_track_authority: false,
    };

    const ruleMatch = content.match(RULE_HEADER_PATTERN);
    if (ruleMatch) {
      metadata.rule_number = ruleMatch[1].trim();
      metadata.rule_title = ruleMatch[2].trim();

      const baseRule = metadata.rule_number.split(".")[0];
      const ruleNum = parseInt(baseRule, 10);

      if (ruleNum >= 700 && ruleNum <= 710) {
        metadata.is_on_track_protection = true;
      }

      if (baseRule === "701") metadata.is_job_briefing = true;
      if (baseRule === "704") metadata.is_ec1_rule = true;
      if (baseRule === "707") metadata.is_conditional_stop = true;
      if (baseRule === "705") metadata.is_itd_taw_coord = true;
      if (baseRule === "712") metadata.is_ote_rule = true;
      if (baseRule === "703") metadata.is_adjacent_track_safety = true;
      if (baseRule === "305") metadata.is_working_limits = true;
      if (baseRule === "313") metadata.is_crossing_malfunction = true;
      if (baseRule === "314") metadata.is_crossing_protection = true;
      if (baseRule === "614") metadata.is_track_authority = true;
    }

    return {
      ...doc,
      metadata,
    };
  });

  return chunks;
}
