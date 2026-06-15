import { Hono } from 'hono';
import { cors } from "hono/cors";
import { uploadRoutes } from "./routes/upload";
import { processRoutes } from "./routes/process";
import { podcastRoutes } from "./routes/podcast";
import { chatRoutes } from "./routes/chat";
import { demoRoutes } from "./routes/demo";

const app = new Hono()
  .basePath('/api')
  .use(cors({ origin: (origin) => origin ?? "*", credentials: true, exposeHeaders: ["set-auth-token"] }))
  .get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }, 200))
  .get('/health', (c) => c.json({ status: 'ok' }, 200))
  .route('/upload', uploadRoutes)
  .route('/process', processRoutes)
  .route('/podcast', podcastRoutes)
  .route('/chat', chatRoutes)
  .route('/demo', demoRoutes);

export type AppType = typeof app;
export default app;
