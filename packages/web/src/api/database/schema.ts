import { text, integer, sqliteTable } from "drizzle-orm/sqlite-core";

export const podcasts = sqliteTable("podcasts", {
  id: text("id").primaryKey(),
  pdfKey: text("pdf_key"),
  audioKey: text("audio_key"),
  audioUrl: text("audio_url"),
  title: text("title"),
  status: text("status").notNull().default("queued"),
  mode: text("mode").notNull().default("student"),
  // New customization columns
  language: text("language").notNull().default("en"),
  durationMins: integer("duration_mins").notNull().default(10),
  tone: text("tone").notNull().default("conversational"),
  voiceSpeed: text("voice_speed").notNull().default("1.0"),
  ttsEngine: text("tts_engine").notNull().default("edge"), // "edge" | "elevenlabs"
  scriptJson: text("script_json"),
  insightsJson: text("insights_json"),
  continueLearningJson: text("continue_learning_json"),
  hackathonIdeasJson: text("hackathon_ideas_json"),
  paperOverviewJson: text("paper_overview_json"),
  duration: integer("duration"),
  audioSize: integer("audio_size"),
  audioBitrate: integer("audio_bitrate"),
  transcriptText: text("transcript_text"),
  isDemo: integer("is_demo", { mode: "boolean" }).default(false),
  demoSlug: text("demo_slug"),
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
  updatedAt: integer("updated_at").notNull().$defaultFn(() => Date.now()),
});

export const jobs = sqliteTable("jobs", {
  id: text("id").primaryKey(),
  podcastId: text("podcast_id").notNull().references(() => podcasts.id),
  status: text("status").notNull().default("queued"),
  stage: text("stage").default(""),
  progress: integer("progress").default(0),
  error: text("error"),
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
  updatedAt: integer("updated_at").notNull().$defaultFn(() => Date.now()),
});

export const chunks = sqliteTable("chunks", {
  id: text("id").primaryKey(),
  podcastId: text("podcast_id").notNull().references(() => podcasts.id),
  text: text("text").notNull(),
  pageNumber: integer("page_number").default(0),
  chunkIndex: integer("chunk_index").default(0),
  createdAt: integer("created_at").notNull().$defaultFn(() => Date.now()),
});
