import { fieldError } from "../src/lib/publicRequests.js";
import { fail, save, submitForm } from "./_lib/forms.js";

async function account(db,authorization) {
  if (!authorization.startsWith("Bearer ")) return;
  const {data:{user},error} = await db.auth.getUser(authorization.slice(7));
  if (error || !user?.email) return;
  const {data:profile} = await db.from("profiles")
    .select("role,full_name,institution_name,institution_slug,account_status").eq("id",user.id).single();
  if (!profile || profile.account_status !== "active") return;
  const name = profile.role === "individual" ? profile.full_name?.trim() || user.email
    : profile.institution_name?.trim() || profile.institution_slug;
  return {name,email:user.email,origin:profile.role};
}

export default function handler(req,res) {
  return submitForm(req,res,async (db,body) => {
    const sender = req.headers.authorization ? await account(db,req.headers.authorization)
      : {name:body.name,email:body.email,origin:"website"};
    if (!sender) return fail(res,401);
    if (fieldError("name",sender.name)) return fail(res,400,"Please enter your name.");
    if (fieldError("email",sender.email)) return fail(res,400,"Please enter a valid email address.");
    const subject = body.subject ?? "";
    if (typeof subject !== "string" || subject.length>200 || /[\r\n]/.test(subject) ||
        (sender.origin !== "website" && !subject.trim())) return fail(res,400,"Please enter a subject.");
    if (typeof body.message !== "string" || !body.message.trim() || body.message.length>5000) {
      return fail(res,400,"Please enter a message.");
    }
    return save(db,res,"contact_messages",body.submissionId,{
      ...sender,email:sender.email.trim().toLowerCase(),subject:subject.trim() || null,message:body.message
    });
  });
}
