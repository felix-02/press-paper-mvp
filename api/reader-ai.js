import { createClient } from "@supabase/supabase-js";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validQuestion = value => typeof value === "string" && value.trim().length > 0 && value.length <= 2000;

// Treat service output as data. The app resolves source links using the public
// organisation and signed files on the release, never an arbitrary provider URL.
export function readAnswer(data) {
  if (data?.found === false) return { found: false, answer: "", sources: [] };
  if (data?.found !== true || typeof data.answer !== "string" || !data.answer.trim()
      || !Array.isArray(data.sources) || !data.sources.length) return null;
  const sources = [];
  for (const source of data.sources) {
    const { type, label, index = 0, page, time } = source ?? {};
    if (!["overview", "document", "audio", "website"].includes(type)
        || typeof label !== "string" || !label.trim() || !Number.isInteger(index) || index < 0
        || (type === "document" && (!Number.isInteger(page) || page < 1))
        || (type === "audio" && (!Number.isFinite(time) || time < 0))) return null;
    sources.push({ type, label, index, page, time });
  }
  return { found: true, answer: data.answer, sources };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const { ASK_AI_ENABLED, READER_AI_URL, READER_AI_KEY, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = process.env;
  const enabled = Boolean(ASK_AI_ENABLED === "true" && READER_AI_URL?.startsWith("https://") &&
    READER_AI_KEY && VITE_SUPABASE_URL && VITE_SUPABASE_ANON_KEY);
  if (req.method === "GET") return res.status(200).json({ enabled });
  if (req.method !== "POST") return res.status(405).end();
  if (!enabled) return res.status(503).end();
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) return res.status(401).end();
  const { releaseId, question, previous = [] } = req.body ?? {};
  const ask = question !== undefined;
  if (typeof releaseId !== "string" || !uuid.test(releaseId) || (ask && !validQuestion(question)) ||
    !Array.isArray(previous) || previous.length > 100 || !previous.every(validQuestion)) return res.status(400).end();
  try {
    // PostgREST verifies the user's JWT and the RPC checks the account, release
    // visibility, current revision and daily allowance before any provider call.
    const db = createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, {
      auth: { persistSession:false, autoRefreshToken:false }, global: { headers: { Authorization: authorization } },
    });
    const { data, error } = await db.rpc("reader_ai_context", { release_id:releaseId, ask }).maybeSingle();
    if (error || !data) return res.status(403).end();
    if (!ask) return res.status(200).json({ summary: data.summary.slice(0,5), suggestions:data.suggestions.slice(0,3) });
    if (!data.allowed) return res.status(429).end();
    const result = await fetch(READER_AI_URL, {
      method:"POST", redirect:"error", signal:AbortSignal.timeout(25000),
      headers:{ "Content-Type":"application/json", Authorization:"Bearer " + READER_AI_KEY },
      body: JSON.stringify({ releaseId, version:data.source_version, question:question.trim(), previous }),
    });
    const answer = result.ok && readAnswer(await result.json());
    if (!answer) return res.status(502).end();
    return res.status(200).json(answer);
  } catch {
    return res.status(502).end();
  }
}
