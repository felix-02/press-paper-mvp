import { database,uuid } from "./_lib/forms.js";
import { tryDelivery } from "./_lib/formMail.js";

export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Referrer-Policy","no-referrer");
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).end();
  const token = req.query?.token;
  if (typeof token !== "string" || !uuid.test(token)) return res.status(400).end();
  try {
    const db = database();
    const {data,error} = await db.from("early_access_subscribers")
      .update({unsubscribed_at:new Date().toISOString()})
      .eq("unsubscribe_token",token).is("unsubscribed_at",null).select("id").maybeSingle();
    if (error) throw error;
    if (data) await tryDelivery(db,data.id);
    res.setHeader("Content-Type","text/plain; charset=utf-8");
    return res.status(200).send("You have been removed from the Presspaper early access list.");
  } catch {
    return res.status(503).send("Could not unsubscribe. Please try again.");
  }
}
