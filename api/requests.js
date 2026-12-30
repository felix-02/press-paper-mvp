import { fieldsFor, fieldError } from "../src/lib/publicRequests.js";
import { database, fail, save, submitForm } from "./_lib/forms.js";
import { deliverPending, onList } from "./_lib/formMail.js";

export default async function handler(req,res) {
  const env = process.env;
  if (req.method === "GET") {
    res.setHeader("Cache-Control","no-store");
    if (!env.CRON_SECRET || req.headers.authorization !== "Bearer "+env.CRON_SECRET) return res.status(401).end();
    try {
      return res.status(200).json(await deliverPending(database()));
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
    const existing = await db.from("early_access_subscribers").select("id").eq("email",answers.email).maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data) return res.status(200).json({ok:true});
    if (!env.RESEND_API_KEY) return fail(res,503);
    if (await onList(answers.email,segment_id)) return res.status(200).json({ok:true});
    return save(db,res,"early_access_subscribers",body.submissionId,{...answers,segment_id});
  });
}
