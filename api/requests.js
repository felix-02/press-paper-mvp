import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { fieldsFor, fieldError } from "../src/lib/publicRequests.js";

const table = "institution_requests";
async function resendCall(action) {
  let result = await action();
  if (result.error?.statusCode === 429) {
    await new Promise(resolve => setTimeout(resolve,1200));
    result = await action();
  }
  return result;
}

async function subscribe({contacts},email,segmentId) {
  const found = await resendCall(() => contacts.get({email}));
  if (found.error && found.error.statusCode !== 404 && found.error.name !== "not_found") throw found.error;
  if (!found.data?.id) {
    const {error} = await resendCall(() => contacts.create({
      email, unsubscribed:false, ...(segmentId && {segments:[{id:segmentId}]})
    }));
    if (!error) return;
    // A simultaneous request can create the same address first.
    if (!(await resendCall(() => contacts.get({email}))).data?.id) throw error;
  }
  if (segmentId) {
    const {error} = await resendCall(() => contacts.segments.add({email,segmentId}));
    if (error && !/already (?:exists|in|a member)/i.test(error.message)) throw error;
  }
}

async function notify(db,resend,row,env) {
  if (!resend) return false;
  let timer;
  try {
    const mail = resend.emails.send({
      from:env.FROM_EMAIL || "Presspaper <onboarding@resend.dev>",
      to:env.CONTACT_TO_EMAIL || "info@presspaper.ai",
      replyTo:row.email,
      subject:(row.kind === "account" ? "Account Request: " : "Brochure Request: ")+row.institution,
      text:[
        "Institution Name: "+row.institution,
        "Category: "+row.category,
        ...(row.website ? ["Official Website: "+row.website] : []),
        "Your Name: "+row.name,
        "Official Email: "+row.email,
        "Submitted: "+row.created_at
      ].join("\n")
    },{idempotencyKey:"request-"+row.id});
    const {error} = await Promise.race([mail,new Promise((_,reject) => {
      timer = setTimeout(() => reject(Error("Delivery timed out")),6000);
    })]);
    const now = new Date().toISOString();
    const saved = await db.from(table).update({last_attempt:now,...(!error && {notified_at:now})}).eq("id",row.id);
    return !error && !saved.error;
  } catch {
    // The persisted row stays in the retry queue. Never log contact details.
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  const env = process.env;
  const retry = req.method === "GET";
  if (retry && (!env.CRON_SECRET || req.headers.authorization !== "Bearer "+env.CRON_SECRET)) return res.status(401).end();
  if (!retry && req.method !== "POST") return res.status(405).end();
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !env.VITE_SUPABASE_URL) return res.status(503).json({ok:false});
  try {
    const db = createClient(env.VITE_SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
    if (retry) {
      if (!resend) return res.status(503).end();
      const {data,error} = await db.from(table).select("*").is("notified_at",null)
        .lt("created_at",new Date(Date.now()-600000).toISOString())
        .order("last_attempt",{nullsFirst:true}).limit(20);
      if (error) throw error;
      let delivered = 0;
      for (const row of data) {
        if (await notify(db,resend,row,env)) delivered++;
        await new Promise(resolve => setTimeout(resolve,550));
      }
      return res.status(200).json({delivered,pending:data.length-delivered});
    }
    if (!req.headers["content-type"]?.startsWith("application/json")) return res.status(415).end();
    const ip = String(req.headers["x-vercel-forwarded-for"] || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "local").split(",")[0].trim();
    const visitor_key = createHmac("sha256",key).update(ip).digest("hex");
    const limit = await db.rpc("allow_public_request",{visitor_key});
    if (limit.error) throw limit.error;
    if (limit.data !== true) return res.status(429).json({ok:false});
    let body = req.body;
    if (typeof body === "string") {
      try { body=JSON.parse(body); } catch { return res.status(400).json({ok:false}); }
    }
    const type = body?.type;
    if (!["account","brochure","updates"].includes(type) || body.company ||
        fieldsFor(type).some(field => fieldError(field,body[field]))) return res.status(400).json({ok:false});
    const answers = Object.fromEntries(fieldsFor(type).map(field => [field,body[field].trim()]));
    answers.email = answers.email.toLowerCase();
    if (type === "updates") {
      if (!resend) return res.status(503).json({ok:false});
      await subscribe(resend,answers.email,env.RESEND_SEGMENT_ID || env.RESEND_AUDIENCE_ID);
    } else {
      const {data,error} = await db.from(table).insert({kind:type,...answers}).select().single();
      if (error || !data) throw error ?? Error();
      if (!await notify(db,resend,data,env)) console.warn("Request notification pending retry");
    }
    return res.status(200).json({ok:true});
  } catch {
    return res.status(503).json({ok:false});
  }
}
