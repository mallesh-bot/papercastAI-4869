import { Hono } from "hono";
import { getPresignedUploadUrl } from "../lib/s3";

const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE ?? "26214400"); // 25MB

export const uploadRoutes = new Hono()
  .post("/presign", async (c) => {
    try {
      const { filename, contentType, size } = await c.req.json();

      if (contentType !== "application/pdf") {
        return c.json({ success: false, error: { code: "INVALID_TYPE", message: "Only PDF files are accepted." } }, 400);
      }
      if (size > MAX_FILE_SIZE) {
        return c.json({ success: false, error: { code: "FILE_TOO_LARGE", message: "File exceeds 25MB limit." } }, 400);
      }

      const key = `pdfs/${Date.now()}_${Math.random().toString(36).slice(2)}.pdf`;
      const url = await getPresignedUploadUrl(key, contentType, 600);
      return c.json({ success: true, data: { url, key } }, 200);
    } catch (e) {
      return c.json({ success: false, error: { code: "PRESIGN_ERROR", message: "Failed to generate upload URL." } }, 500);
    }
  });
