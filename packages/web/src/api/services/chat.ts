import { generateText } from "ai";
import { model } from "../lib/gateway";
import { db } from "../database";
import { chunks } from "../database/schema";
import { eq } from "drizzle-orm";

// BM25-lite: keyword overlap scoring
function scoreChunk(chunkText: string, query: string): number {
  const queryTokens = query.toLowerCase().split(/\W+/).filter(t => t.length > 2);
  const chunkLower = chunkText.toLowerCase();
  let score = 0;
  for (const token of queryTokens) {
    const matches = (chunkLower.match(new RegExp(token, "g")) ?? []).length;
    score += matches;
  }
  return score;
}

export async function answerFromPaper(podcastId: string, question: string): Promise<string> {
  const allChunks = await db.select().from(chunks).where(eq(chunks.podcastId, podcastId));

  if (!allChunks.length) {
    return "I don't have access to the document content for this podcast.";
  }

  const scored = allChunks
    .map(c => ({ ...c, score: scoreChunk(c.text, question) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const context = scored.map((c, i) => `[Passage ${i + 1}]:\n${c.text}`).join("\n\n");

  const prompt = `You are an AI assistant that answers questions about a research paper.

DOCUMENT PASSAGES:
${context}

USER QUESTION: ${question}

Instructions:
- Answer ONLY using information from the document passages above
- If the answer is not in the passages, say "This information is not mentioned in the paper"
- Be concise and accurate
- Do not hallucinate or add information not present in the passages`;

  const { text } = await generateText({ model, prompt, maxTokens: 500 });
  return text;
}
