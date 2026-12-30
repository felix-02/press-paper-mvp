import { createHmac,randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { tryDelivery } from "./formMail.js";

export const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export const fail = (res,status,error) => res.status(status).json({ok:false,error});

export function database() {
  const {VITE_SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY} = process.env;
  if (!VITE_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw Error("Incomplete database configuration");
  return createClient(VITE_SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
}

export async function submitForm(req,res,submit) {
  res.setHeader("Cache-Control","no-store");
  if (req.method !== "POST") return res.status(405).end();
  if (!req.headers["content-type"]?.startsWith("application/json")) return res.status(415).end();
  let body = req.body;
  if (typeof body === "string") {
    try { body=JSON.parse(body); } catch { return fail(res,400); }
  }
  if (!body || body.company || (body.submissionId !== undefined &&
      (typeof body.submissionId !== "string" || !uuid.test(body.submissionId)))) return fail(res,400);
  try {
    const db = database();
    const ip = String(req.headers["x-vercel-forwarded-for"] || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "local").split(",")[0].trim();
    const visitor_key = createHmac("sha256",process.env.SUPABASE_SERVICE_ROLE_KEY).update(ip).digest("hex");
    const limit = await db.rpc("allow_public_request",{visitor_key});
    if (limit.error) throw limit.error;
    if (limit.data !== true) return fail(res,429);
    return await submit(db,body);
  } catch {
    return fail(res,503);
  }
}

// A repeated POST may arrive after a successful commit but before the browser
// receives the result. Only return a reference for the original submission.
export async function save(db,res,table,submissionId,answers) {
  const id = submissionId ?? randomUUID();
  let {data,error} = await db.from(table).insert({id,...answers}).select().single();
  if (error?.code === "23505") {
    if (table === "early_access_subscribers") return res.status(200).json({ok:true});
    const previous = await db.from(table).select("*").eq("id",id).single();
    if (!previous.data || Object.keys(answers).some(key => answers[key] !== previous.data[key])) return fail(res,409);
    data = previous.data;
  } else if (error || !data) {
    return fail(res,503);
  } else {
    await tryDelivery(db,id);
  }
  return res.status(200).json({ok:true,...(data.reference && {reference:data.reference})});
}
