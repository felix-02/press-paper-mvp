import { database,fail,uuid } from "./_lib/forms.js";
import { tryDelivery } from "./_lib/formMail.js";
import { fieldError } from "../src/lib/publicRequests.js";

export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Referrer-Policy","no-referrer");
  const legacy = req.query?.token;
  // Old emails can be opened safely, including by link scanners.
  if (req.method === "GET") {
    const valid = typeof legacy === "string" && uuid.test(legacy);
    return res.redirect(302,valid ? "/unsubscribe#code="+legacy : "/");
  }
  if (req.method !== "POST") return res.status(405).end();
  if (process.env.VITE_BACK_SOON === "true") return fail(res,503);
  const oneClick = legacy && (req.body?.["List-Unsubscribe"] === "One-Click" ||
    req.body === "List-Unsubscribe=One-Click");
  if (!oneClick && !req.headers["content-type"]?.startsWith("application/json")) return fail(res,415);
  const {code,action,email} = oneClick ? {code:legacy,action:"unsubscribe"} : req.body || {};
  if (typeof code !== "string" || !uuid.test(code)) return fail(res,404);
  try {
    const db = database();
    let address = email;
    if (action === "lookup" || oneClick) {
      const {data,error} = await db.from("early_access_subscribers").select("email")
        .eq("unsubscribe_token",code).maybeSingle();
      if (error) throw error;
      if (!data) return fail(res,404);
      if (!oneClick) return res.status(200).json({ok:true,email:data.email});
      address = data.email;
    }
    if (action !== "unsubscribe" || fieldError("email",address)) return fail(res,400);
    const {data:id,error} = await db.rpc("request_unsubscribe",{
      p_token:code,p_email:address.trim(),p_segment:process.env.RESEND_SEGMENT_ID || process.env.RESEND_AUDIENCE_ID || null
    });
    if (error) throw error;
    if (!id) return fail(res,404);
    await tryDelivery(db,id);
    return res.status(200).json({ok:true});
  } catch {
    return fail(res,503);
  }
}
