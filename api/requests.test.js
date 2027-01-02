import { afterEach,beforeEach,describe,expect,it,vi } from "vitest";
import unsubscribe from "./unsubscribe.js";
import handler from "./requests.js";
import { fieldError } from "../src/lib/publicRequests.js";

const {db,send,contacts} = vi.hoisted(() => ({
  db:{rpc:vi.fn(),from:vi.fn(),insert:vi.fn(),select:vi.fn(),single:vi.fn(),update:vi.fn(),eq:vi.fn(),is:vi.fn(),maybeSingle:vi.fn()},
  send:vi.fn(),
  contacts:{get:vi.fn(),create:vi.fn(),segments:{add:vi.fn(),list:vi.fn(),remove:vi.fn()}}
}));
vi.mock("@supabase/supabase-js",()=>({createClient:()=>db}));
vi.mock("resend",()=>({Resend:class {contacts=contacts;emails={send};}}));

const sample={institution:"Example Council",category:"Councils",name:"Alex Example",email:"EXAMPLE@gmail.com",website:"example.org"};
const jobs=(payload,audiences=["receipt","staff"])=>audiences.map(audience=>({job_id:"job-"+audience,audience,kind:payload.kind||"updates",payload}));
const row={id:"request1",created_at:"2026-12-27T12:00:00Z",...sample,email:"example@gmail.com",kind:"account"};
beforeEach(()=>{
  vi.resetAllMocks();
  for(const [key,value] of Object.entries({VITE_SUPABASE_URL:"https://example.test",SUPABASE_SERVICE_ROLE_KEY:"example",CONTACT_TO_EMAIL:"requests@example.org",RESEND_API_KEY:"test",RESEND_SEGMENT_ID:"segment",CRON_SECRET:"secret"}))vi.stubEnv(key,value);
  for (const fn of Object.values(db)) fn.mockReturnValue(db);
  db.single.mockResolvedValue({data:row});
  db.rpc.mockImplementation(async name=>({data:name==="allow_public_request"?true:name==="updates_blocked"?false:jobs(row)}));
  db.maybeSingle.mockResolvedValue({data:null});
  vi.stubEnv("PUBLIC_SITE_URL","https://presspaper.test");
  vi.stubEnv("FROM_EMAIL","Presspaper <mail@presspaper.test>");
  send.mockResolvedValue({error:null});
});
afterEach(()=>{vi.unstubAllEnvs();vi.restoreAllMocks()});
async function request(type,answers=sample,auth="") {
  const res={setHeader:vi.fn(),json:vi.fn(),end:vi.fn(),status:vi.fn().mockReturnThis()};
  await handler({method:type?"POST":"GET",headers:{"content-type":"application/json",authorization:auth},body:{type,...answers}},res);
  return res.status.mock.calls[0][0];
}
describe("homepage forms",()=>{
  it("accepts personal email and optional URL prefixes",()=>{
    for(const site of ["www.example.org","https://council.gov.uk/news","example.org","http://example.org"]) expect(fieldError("website",site)).toBe("");
    for(const site of ["garbage","https://","javascript:alert(1)","ftp://example.org","example .org"])expect(fieldError("website",site)).toBeTruthy();
    expect(fieldError("email","council@outlook.com")).toBe("");
  });
  it("refuses invalid or missing fields, bots and excess attempts before storage",async()=>{
    for (const key of Object.keys(sample)) expect(await request("account",{...sample,[key]:" "})).toBe(400);
    for (const fields of [{category:"Health"},{website:"not-url"},{email:"a@a"},{company:"bot"},{name:123},{institution:"one\ntwo"}]) {
      expect(await request("account",{...sample,...fields})).toBe(400);
    }
    db.rpc.mockResolvedValueOnce({data:false});
    expect(await request("updates")).toBe(429);
    expect(db.insert).not.toHaveBeenCalled();expect(send).not.toHaveBeenCalled();
  });
  it("delivers the account confirmation and staff notification using the saved fields",async()=>{
    expect(await request("account")).toBe(200);
    expect(db.insert).toHaveBeenCalledWith({...sample,id:expect.any(String),email:row.email,kind:"account"});
    expect(send).toHaveBeenCalledTimes(2);
    const [[mail],[staff,options]]=send.mock.calls;
    expect(mail).toMatchObject({to:row.email,replyTo:"info@presspaper.ai",subject:"Institution Account: Verification in Progress",from:"Presspaper <mail@presspaper.test>"});
    expect(staff).toMatchObject({to:"requests@example.org",replyTo:row.email,subject:"Account Request: Example Council"});
    for(const value of [row.name,row.institution,row.category,row.website]) {
      expect(staff.text).toContain(value);
      expect(mail.html).toContain(value);
      expect(mail.text).toContain(value);
    }
    expect(options.idempotencyKey).toContain(row.id);
    expect(db.update.mock.calls.at(-1)[0].notified_at).toBeTruthy();
  });

  it("saves before confirming a brochure and retries failed staff mail privately",async()=>{
    const brochure={...row,kind:"brochure",website:null};
    db.single.mockResolvedValueOnce({error:true}).mockResolvedValueOnce({data:brochure});
    vi.spyOn(console,"warn").mockImplementation(()=>{});
    expect(await request("brochure")).toBe(503);
    expect(send).not.toHaveBeenCalled();
    db.rpc.mockResolvedValueOnce({data:true}).mockResolvedValueOnce({data:jobs(brochure)});
    send.mockResolvedValueOnce({error:null}).mockResolvedValueOnce({error:{statusCode:503}});
    expect(await request("brochure",{...sample,website:""})).toBe(200);
    expect(db.insert.mock.calls[1][0]).not.toHaveProperty("website");
    const mail=send.mock.calls[0][0];
    expect(mail.subject).toBe("Personalised Brochure Request");
    expect(mail.text).toContain("3 to 5 working days");
    expect(mail.html).not.toContain("Website");
    expect(mail).not.toHaveProperty("attachments");
    expect(send.mock.calls[1][0].subject).toBe("Brochure Request: Example Council");
    expect(db.update.mock.calls[1][0]).toEqual({last_error:"provider_503"});
    expect(await request(null)).toBe(401);
    db.rpc.mockResolvedValueOnce({data:jobs(brochure,["staff"])});
    expect(await request(null,{},"Bearer secret")).toBe(200);
    expect(send.mock.calls[2][1]).toEqual(send.mock.calls[1][1]);
    expect(send).toHaveBeenCalledTimes(3);
    expect(db.update.mock.calls.at(-1)[0].notified_at).toBeTruthy();
  });

  it("skips local duplicates and legacy early access members",async()=>{
    db.maybeSingle.mockResolvedValueOnce({data:{id:"existing"}});
    expect(await request("updates")).toBe(200);
    contacts.get.mockResolvedValueOnce({data:{id:"existing"}});
    contacts.segments.list.mockResolvedValue({data:{data:[{id:"segment"}]}});
    expect(await request("updates")).toBe(200);
    expect(send).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
  });


  it("uses the permanent presspaper.ai link, checks the do-not-email list and suppresses duplicate submissions",async()=>{
    const token="997827bb-d4e6-4dfd-8d52-979eca92221a";
    const subscriber={id:row.id,created_at:row.created_at,email:row.email,unsubscribe_token:token,segment_id:"segment"};
    let joined = false;
    db.rpc.mockImplementation(async name=>{
      if(name==="allow_public_request")return {data:true};
      if(name==="updates_blocked")return {data:false};
      if(name==="join_updates") {
        const id = joined ? null : row.id;
        joined = true;
        return {data:id};
      }
      return {data:jobs(subscriber)};
    });
    contacts.get.mockResolvedValue({error:{statusCode:404}});
    contacts.create.mockResolvedValue({data:{id:"new"}});
    expect(await request("updates")).toBe(200);
    expect(contacts.create).toHaveBeenCalledWith({email:row.email,unsubscribed:false,segments:[{id:"segment"}]});
    const mail=send.mock.calls[0][0];
    expect(mail.subject).toEqual("You are on the Early Access List");
    const link="https://presspaper.ai/unsubscribe#code="+token;
    for(const body of [mail.html,mail.text]){
      expect(body).toContain(link);
      expect(body).toContain(mail.subject);
      expect(body).not.toContain(row.email);
      expect(body).not.toContain("vercel.app");
    }
    expect(await request("updates")).toBe(200);
    expect(send).toHaveBeenCalledTimes(2);
    expect(db.rpc).toHaveBeenCalledWith("updates_blocked",{p_email:row.email});
  });

  it("keeps a pending receipt from being sent once the address is suppressed",async()=>{
    db.rpc.mockResolvedValueOnce({data:jobs({email:row.email},["receipt"])}).mockResolvedValueOnce({data:true});
    expect(await request(null,{},"Bearer secret")).toBe(200);
    expect(contacts.get).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});

const code="997827bb-d4e6-4dfd-8d52-979eca92221a";
async function optOut(body,method="POST"){
  const res={setHeader:vi.fn(),end:vi.fn(),json:vi.fn(),redirect:vi.fn(),status:vi.fn().mockReturnThis()};
  await unsubscribe({method,headers:{"content-type":"application/json"},query:{token:code},body:{code,...body}},res);
  return res;
}

describe("unsubscribe",()=>{
  it("keeps link scanners and lookups read-only, and rejects invalid codes",async()=>{
    const get=await optOut({},"GET");
    expect(get.redirect).toHaveBeenCalledWith(302,"/unsubscribe#code="+code);
    db.maybeSingle.mockResolvedValueOnce({data:{email:row.email}});
    expect((await optOut({action:"lookup"})).json).toHaveBeenCalledWith({ok:true,email:row.email});
    expect((await optOut({action:"lookup"})).status).toHaveBeenCalledWith(404);
    expect((await optOut({action:"unsubscribe",email:"bad@"})).status).toHaveBeenCalledWith(400);
    expect(db.update).not.toHaveBeenCalled();
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("accepts edited addresses, saves before removal and keeps the same response on repeat",async()=>{
    const body={action:"unsubscribe",email:" OTHER@example.org "};
    db.rpc.mockResolvedValueOnce({error:true});
    expect((await optOut(body)).status).toHaveBeenCalledWith(503);
    expect(contacts.segments.remove).not.toHaveBeenCalled();
    const task=jobs({email:"other@example.org",segment_id:"segment"},["unsubscribe"]);
    db.rpc.mockResolvedValueOnce({data:row.id}).mockResolvedValueOnce({data:task})
      .mockResolvedValueOnce({data:row.id}).mockResolvedValueOnce({data:[]});
    contacts.segments.remove.mockResolvedValue({error:{statusCode:404}});
    for(let i=0;i<2;i++) expect((await optOut(body)).json).toHaveBeenCalledWith({ok:true});
    expect(db.rpc).toHaveBeenCalledWith("request_unsubscribe",{p_token:code,p_email:"OTHER@example.org",p_segment:"segment"});
    expect(contacts.segments.remove).toHaveBeenCalledTimes(1);
    expect(contacts.segments.remove).toHaveBeenCalledWith({email:"other@example.org",segmentId:"segment"});
    expect(send).not.toHaveBeenCalled();
  });
});
