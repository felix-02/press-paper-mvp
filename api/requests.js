import { randomUUID } from "node:crypto";
import { retryDeletions } from "./_lib/privacy.js";
import { fieldsFor, fieldError } from "../src/lib/publicRequests.js";
import { database, fail, save, submitForm } from "./_lib/forms.js";
import { deliverPending, onList, tryDelivery } from "./_lib/formMail.js";

export default async function handler(req,res) {
  const env = process.env;
  if (req.method === "GET") {
    res.setHeader("Cache-Control","no-store");
    if (!env.CRON_SECRET || req.headers.authorization !== "Bearer "+env.CRON_SECRET) return res.status(401).end();
    if (env.VITE_BACK_SOON === "true") return fail(res,503);
    try {
      const db = database();
      await retryDeletions(db).catch(()=>console.warn("Analytics deletion pending retry"));
      const result = await deliverPending(db);
      return res.status(200).json(result);
    } catch {
      return fail(res,503);
    }
  }
  return submitForm(req,res,async (db,body) => {
    const type = body.type;
    if (!["account","brochure","updates"].includes(type) ||
        fieldsFor(type).some(field => fieldError(field,body[field]))) return fail(res,400);
    const answers = Object.fromEntries(fieldsFor(type).map(field => [field,body[field].trim()]));
    answers.email = answers.email.toLowerCase();
    if (type !== "updates") return save(db,res,"institution_requests",body.submissionId,{kind:type,...answers});

    const segment_id = env.RESEND_SEGMENT_ID || env.RESEND_AUDIENCE_ID || null;
    const existing = await db.from("early_access_subscribers").select("unsubscribed_at").eq("email",answers.email).maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data && !existing.data.unsubscribed_at) return res.status(200).json({ok:true});
    if (!env.RESEND_API_KEY) return fail(res,503);
    const suppressed = await db.rpc("updates_blocked",{p_email:answers.email});
    if (suppressed.error) throw suppressed.error;
    if (!suppressed.data && await onList(answers.email,segment_id)) return res.status(200).json({ok:true});
    const {data:id,error} = await db.rpc("join_updates",{
      p_id:body.submissionId ?? randomUUID(),p_email:answers.email,p_segment:segment_id
    });
    if (error) throw error;
    if (id) await tryDelivery(db,id);
    return res.status(200).json({ok:true});
  });
}
