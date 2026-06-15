import { Hono } from "hono";
import { answerFromPaper } from "../services/chat";

export const chatRoutes = new Hono()
  .post("/", async (c) => {
    try {
      const { podcastId, question } = await c.req.json();
      if (!podcastId || !question?.trim()) {
        return c.json({ success: false, error: { code: "MISSING_PARAMS", message: "podcastId and question are required." } }, 400);
      }

      const answer = await answerFromPaper(podcastId, question.trim());
      return c.json({ success: true, data: { answer } }, 200);
    } catch (e) {
      return c.json({ success: false, error: { code: "CHAT_ERROR", message: "Failed to generate answer." } }, 500);
    }
  });
