# PaperCast AI — Build Progress

## Done
- [x] app_init
- [x] design.md
- [x] Install deps (three, @react-three/fiber, framer-motion, pdf-parse, zod, wavesurfer.js, zustand, aws-sdk, tanstack-query, lucide-react, edge-tts pip)
- [x] DB schema (podcasts, jobs, chunks)
- [x] s3.ts, gateway.ts, logger.ts, ratelimit.ts
- [x] services/pdf.ts
- [x] services/script.ts
- [x] services/tts.ts
- [x] services/audio.ts
- [x] services/chat.ts

## In Progress
- [ ] services/worker.ts (background job runner)
- [ ] services/cleanup.ts
- [ ] API routes: upload, process, podcast, chat, demo, cleanup
- [ ] api/index.ts wired up

## Todo - Frontend
- [ ] Landing page (HeroCanvas, ScrollStory, FeatureCards, HowItWorks)
- [ ] Studio page (UploadPortal, ProcessingView, PodcastStudio)
- [ ] Zustand store
- [ ] AudioPlayer (wavesurfer.js)
- [ ] Transcript
- [ ] ChatPanel
- [ ] InsightsPanel
- [ ] ResearchTimeline
- [ ] Suspense loaders
- [ ] SEO + accessibility
- [ ] bun run build

## Key Decisions
- RAG chat: BM25-lite keyword scoring over chunks in Turso
- Demo papers: seeded as pre-processed entries (mock data since no live internet PDFs)
- TTS: parallel batches of 5, 2 retries each
- Audio merge: ffmpeg concat, ffprobe for metadata
- No Redis - in-process job queue via DB
