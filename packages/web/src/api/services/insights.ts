import { generateText } from "ai";
import { model } from "../lib/gateway";
import { log } from "../lib/logger";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RelatedTopic {
  topic: string;
  why: string;
  difficulty: "Beginner" | "Medium" | "Advanced";
  order: number;
}

export interface HackathonIdea {
  title: string;
  problem: string;
  features: string[];
  techStack: string[];
  difficulty: "Easy" | "Medium" | "Hard";
}

export interface PaperOverview {
  topic: string;
  objective: string;
  keyFindings: string[];
  methodology: string;
  results: string;
  limitations: string;
  futureScope: string;
}

export interface InsightsResult {
  continueLearning: RelatedTopic[];
  hackathonIdeas: HackathonIdea[];
  paperOverview: PaperOverview;
}

// ─── JSON extractor ───────────────────────────────────────────────────────────
function extractJson(raw: string): string {
  let s = raw.replace(/^```(?:json)?\s*/im, "").replace(/\s*```\s*$/im, "").trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    s = s.slice(start, end + 1);
  }
  return s;
}

// ─── Main function ────────────────────────────────────────────────────────────
export async function generateInsights(
  paperText: string,
  title: string,
  jobId?: string
): Promise<InsightsResult> {
  const docSlice = paperText.slice(0, 8000);

  const prompt = `You are an expert research assistant. Analyze this research paper and return a structured JSON response.

PAPER TITLE: ${title}

PAPER CONTENT (excerpt):
${docSlice}

Return ONLY valid JSON — no markdown, no code fences. Exactly this structure:

{
  "paperOverview": {
    "topic": "brief topic name (e.g. 'Transformer-based NLP')",
    "objective": "1-2 sentences describing the main goal",
    "keyFindings": ["finding 1", "finding 2", "finding 3"],
    "methodology": "1-2 sentences on how they did the research",
    "results": "1-2 sentences on main results/metrics",
    "limitations": "1 sentence on key limitations",
    "futureScope": "1 sentence on future directions"
  },
  "continueLearning": [
    {
      "topic": "Topic Name",
      "why": "Why this is related to the paper",
      "difficulty": "Medium",
      "order": 1
    }
  ],
  "hackathonIdeas": [
    {
      "title": "Project Name",
      "problem": "Problem this project solves",
      "features": ["feature 1", "feature 2", "feature 3"],
      "techStack": ["Tech1", "Tech2", "Tech3"],
      "difficulty": "Medium"
    }
  ]
}

Rules:
- continueLearning: 4-6 topics, ordered by logical learning progression (order 1 first)
- difficulty values for continueLearning: exactly "Beginner", "Medium", or "Advanced"  
- hackathonIdeas: 3-4 realistic project ideas buildable in a hackathon
- difficulty values for hackathonIdeas: exactly "Easy", "Medium", or "Hard"
- Keep descriptions concise but informative
- Return raw JSON only, no commentary`;

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      log({ jobId, stage: "insights_generation", status: "start", meta: { attempt } });
      const { text: raw } = await generateText({ model, prompt, maxTokens: 3000 });
      const jsonStr = extractJson(raw);
      if (!jsonStr) throw new Error("Empty response from AI model");

      const parsed = JSON.parse(jsonStr) as InsightsResult;

      // Validate minimal structure
      if (!parsed.paperOverview || !parsed.continueLearning || !parsed.hackathonIdeas) {
        throw new Error("Invalid insights structure returned");
      }

      log({ jobId, stage: "insights_generation", status: "done", meta: { topics: parsed.continueLearning.length, ideas: parsed.hackathonIdeas.length } });
      return parsed;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      log({ jobId, stage: "insights_generation", status: "failed", error: lastError.message.slice(0, 200), meta: { attempt } });
      if (attempt < 2) await sleep(2000);
    }
  }

  // Return empty fallback instead of throwing — insights are non-critical
  log({ jobId, stage: "insights_generation", status: "fallback", error: lastError?.message });
  return {
    paperOverview: {
      topic: "Research Paper",
      objective: "See transcript for full details.",
      keyFindings: ["See podcast transcript for detailed findings."],
      methodology: "See transcript.",
      results: "See transcript.",
      limitations: "See transcript.",
      futureScope: "See transcript.",
    },
    continueLearning: [],
    hackathonIdeas: [],
  };
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }
