import { setTimeout as delay } from "node:timers/promises";
import { Resend } from "resend";
import { receipt, staffNotification } from "./templates.js";

const support = "info@presspaper.ai";
const missing = error => error?.statusCode === 404 || error?.name === "not_found";

async function call(action) {
  let result = await action();
  if (result.error?.statusCode === 429) {
    await delay(1100);
    result = await action();
  }
  return result;
}

// Check the original landing page list as well as the local unique address.
// A contact on a different list may still join this one.
export async function onList(email,segmentId) {
  const {contacts} = new Resend(process.env.RESEND_API_KEY);
  const {data,error} = await call(() => contacts.get({email}));
  if (missing(error)) return false;
  if (error) throw error;
  if (!data?.id) return false;
  if (data.unsubscribed || !segmentId) return true;
  let after;
  do {
    const result = await call(() => contacts.segments.list({email,after}));
    if (result.error) throw result.error;
    if (result.data.data.some(item => item.id === segmentId)) return true;
    after = result.data.has_more && result.data.data.at(-1)?.id;
  } while (after);
  return false;
}

async function enrol(contacts,{email,segment_id:segmentId,rejoined_at}) {
  const {data,error} = await call(() => contacts.get({email}));
  if (error && !missing(error)) throw error;
  if (data?.unsubscribed) {
    // A segment opt-in cannot override an unrelated global opt-out.
    if (!rejoined_at || segmentId) return false;
    const restored = await call(() => contacts.update({email,unsubscribed:false}));
    if (restored.error) throw restored.error;
  }
  if (!data?.id) {
    const created = await call(() => contacts.create({
      email,unsubscribed:false,...(segmentId && {segments:[{id:segmentId}]})
    }));
    if (created.error) throw created.error;
  } else if (segmentId) {
    const added = await call(() => contacts.segments.add({email,segmentId}));
    if (added.error && !/already (?:exists|in|a member)/i.test(added.error.message)) throw added.error;
  }
  return true;
}

async function blocked(db,email) {
  const {data,error} = await db.rpc("updates_blocked",{p_email:email});
  if (error || typeof data !== "boolean") throw Error("Suppression lookup failed");
  return data;
}

async function deliver(db,resend,{kind,audience,payload:row,job_id}) {
  if (!row) throw Error("Missing submission");
  const {email,segment_id:segmentId} = row;
  if (audience === "unsubscribe") {
    if (row.cancelled) return;
    const {error} = await call(() => segmentId ? resend.contacts.segments.remove({email,segmentId})
      : resend.contacts.update({email,unsubscribed:true}));
    if (error && !missing(error)) throw error;
    return;
  }
  const staff = audience === "staff";
  let link;
  if (kind === "updates" && !staff) {
    if (row.unsubscribed_at || await blocked(db,email)) return;
    if (!await enrol(resend.contacts,row) || await blocked(db,email)) return;
    link = "https://presspaper.ai/unsubscribe#code="+row.unsubscribe_token;
  }
  const env = process.env;
  const address = env.FROM_EMAIL?.match(/<([^>]+)>/)?.[1] || env.FROM_EMAIL || "onboarding@resend.dev";
  const idempotencyKey = staff && row.kind ? "request-"+row.id : "form-"+job_id;
  const message = {
    from:"Presspaper <"+address+">",
    to:staff ? env.CONTACT_TO_EMAIL || support : email,
    replyTo:staff ? email : support,
    ...(staff ? staffNotification(kind,row) : receipt(kind,row,link))
  };
  const {error} = await call(() => resend.emails.send(message,{idempotencyKey}));
  if (error) throw error;
}

async function processJob(db,resend,job) {
  let timer;
  let failure;
  try {
    await Promise.race([deliver(db,resend,job),new Promise((_,reject) => {
      timer = setTimeout(() => reject(Error("Timeout")),8000);
    })]);
  } catch (error) {
    // Do not put provider responses, addresses, or user-entered text in logs.
    failure = Number.isInteger(error?.statusCode) ? "provider_"+error.statusCode : "delivery_failed";
  } finally {
    clearTimeout(timer);
  }
  const now = new Date().toISOString();
  const {error} = await db.from("form_mail_jobs")
    .update({last_error:failure || null,...(!failure && {sent_at:now})}).eq("id",job.job_id);
  if (job.audience === "staff" && job.payload?.kind) {
    await db.from("institution_requests").update({last_attempt:now,...(!failure && {notified_at:now})})
      .eq("id",job.payload.id);
  }
  return !failure && !error;
}

export async function deliverPending(db,submissionId=null) {
  if (!process.env.RESEND_API_KEY) throw Error("Mail unavailable");
  const resend = new Resend(process.env.RESEND_API_KEY);
  const {data,error} = await db.rpc("claim_form_mail",{p_submission_id:submissionId});
  if (error) throw error;
  let delivered = 0;
  for (const job of data) {
    if (await processJob(db,resend,job)) delivered++;
    if (!submissionId) await delay(550);
  }
  return {delivered,pending:data.length-delivered};
}

// The transaction has already committed, including both email jobs.
export async function tryDelivery(db,id) {
  try {
    if (!(await deliverPending(db,id)).pending) return;
  } catch { /* The cron worker can recover the saved jobs. */ }
  console.warn("Form delivery pending retry");
}
