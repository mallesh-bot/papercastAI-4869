export function log(data: {
  jobId?: string;
  stage: string;
  status: "start" | "done" | "failed" | "info";
  time?: number;
  error?: string;
  meta?: Record<string, unknown>;
}) {
  console.log(JSON.stringify({ ...data, time: data.time ?? Date.now() }));
}
