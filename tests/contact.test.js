import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../api/contact.js";
import { receipt } from "../api/_lib/templates.js";

const {db,send} = vi.hoisted(() => ({
  db:{auth:{getUser:vi.fn()},rpc:vi.fn(),from:vi.fn(),insert:vi.fn(),select:vi.fn(),single:vi.fn(),update:vi.fn(),eq:vi.fn()},
  send:vi.fn()
}));
vi.mock("@supabase/supabase-js",()=>({createClient:()=>db}));
vi.mock("resend",()=>({Resend:class {emails={send};}}));

const id = "350b07eb-1e11-4d1a-90af-dae3afa3c461";
const body = {
  name:"Alex & Co",email:"alex@example.org",subject:"<Question>",
  message:"First line\nSecond <script>alert(1)</script>",submissionId:id
};
const saved = {id,name:body.name,email:body.email,subject:body.subject,message:body.message,
  origin:"website",reference:"PP-10002",created_at:"2027-01-04T10:05:00Z"};

async function submit(message = body,authorization) {
  const res = {setHeader:vi.fn(),status:vi.fn().mockReturnThis(),json:vi.fn()};
  await handler({method:"POST",body:message,headers:{"content-type":"application/json",authorization}},res);
  return {status:res.status.mock.calls[0][0],data:res.json.mock.calls[0][0]};
}

describe("contact message references", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("RESEND_API_KEY","local-test");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY","test");
    vi.stubEnv("VITE_SUPABASE_URL","https://example.test");
    for (const key of ["from","insert","select","eq","update"]) db[key].mockReturnValue(db);
    db.single.mockResolvedValue({data:saved});
    db.rpc.mockImplementation(async name => ({data:name==="allow_public_request" ? true :
      ["receipt","staff"].map(audience => ({job_id:audience,audience,kind:"contact",payload:saved}))}));
    send.mockResolvedValue({error:null});
  });
  afterEach(() => {vi.unstubAllEnvs();vi.restoreAllMocks();});

  it("matches the saved reference to the screen, staff notification and escaped receipt", async () => {
    const {status,data} = await submit();
    expect(status).toBe(200);
    expect(data).toEqual({ok:true,reference:saved.reference});
    expect(send).toHaveBeenCalledTimes(2);
    const [[mail],[staff]] = send.mock.calls;
    expect(staff.replyTo).toBe(body.email);
    expect(staff.subject).toContain(data.reference);
    expect(staff.text).toContain(body.message);
    expect(mail).toMatchObject({to:body.email,replyTo:"info@presspaper.ai",subject:data.reference+": We Have Received Your Message"});
    expect(mail.text).toContain(body.message);
    for (const item of [data.reference,"Alex &amp; Co","&lt;Question&gt;","First line<br>Second &lt;script&gt;","4 Jan 2027 at 10:05"]) {
      expect(mail.html).toContain(item);
    }
    expect(mail.html).not.toContain("<script>");
  });

  it("uses UK time, the year at delivery, and omits empty fields", () => {
    const mail = receipt("contact",{...saved,subject:null,created_at:"2026-07-04T23:20:00Z"},null,new Date("2027-01-01T00:00Z"));
    for (const content of [mail.text,mail.html]) {
      expect(content).toContain("5 Jul 2026 at 00:20");
      expect(content).toContain("© 2027 Presspaper. All Rights Reserved.");
      expect(content).not.toContain("Subject");
    }
  });

  it("returns the original reference after a lost response without resending",async () => {
    db.single.mockResolvedValueOnce({error:{code:"23505"}});
    expect((await submit()).data.reference).toBe(saved.reference);
    db.single.mockResolvedValueOnce({error:{code:"23505"}});
    expect((await submit({...body,message:"changed"})).status).toBe(409);
    expect(send).not.toHaveBeenCalled();
  });

  it("reports a failed save, but lets the worker retry either failed email after a commit",async () => {
    db.single.mockResolvedValueOnce({error:{code:"failure"}});
    expect((await submit()).status).toBe(503);
    expect(send).not.toHaveBeenCalled();
    vi.spyOn(console,"warn").mockImplementation(()=>{});
    send.mockRejectedValueOnce(Error("offline"));
    expect((await submit()).data.reference).toBe(saved.reference);
    expect(send).toHaveBeenCalledTimes(2);
    expect(db.update.mock.calls[0][0]).toEqual({last_error:"delivery_failed"});
    expect(db.update.mock.calls[1][0].sent_at).toBeTruthy();
  });

  it.each([["individual","Reader"],["institution","Council"]])("uses the authenticated %s instead of client sender details",async(role,name)=>{
    db.auth.getUser.mockResolvedValue({data:{user:{id,email:"verified@example.org"}}});
    db.single.mockResolvedValueOnce({data:{role,account_status:"active",full_name:"Reader",institution_name:"Council"}});
    expect((await submit(body,"Bearer test")).status).toBe(200);
    expect(db.auth.getUser).toHaveBeenCalledWith("test");
    expect(db.insert).toHaveBeenCalledWith(expect.objectContaining({origin:role,email:"verified@example.org",name}));
  });

  it("rejects expired credentials and malformed submissions before storing",async()=>{
    db.auth.getUser.mockResolvedValue({data:{user:null},error:true});
    expect((await submit(body,"Bearer expired")).status).toBe(401);
    for (const invalid of [{email:"bad"},{message:" "},{subject:"x\nBcc: test"},{submissionId:"invalid"},{company:"bot"}]) {
      expect((await submit({...body,...invalid})).status).toBe(400);
    }
    expect(db.insert).not.toHaveBeenCalled();
  });
});
