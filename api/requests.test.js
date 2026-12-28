import { afterEach,beforeEach,describe,expect,it,vi } from "vitest";
import handler from "./requests.js";
import { fieldError } from "../src/lib/publicRequests.js";

const {db,send,contacts} = vi.hoisted(() => ({
  db:{rpc:vi.fn(),from:vi.fn(),insert:vi.fn(),select:vi.fn(),single:vi.fn(),update:vi.fn(),eq:vi.fn(),is:vi.fn(),lt:vi.fn(),order:vi.fn(),limit:vi.fn()},
  send:vi.fn(),
  contacts:{get:vi.fn(),create:vi.fn(),segments:{add:vi.fn()}}
}));
vi.mock("@supabase/supabase-js",()=>({createClient:()=>db}));
vi.mock("resend",()=>({Resend:class {contacts=contacts;emails={send};}}));

const sample={institution:"Example Council",category:"Councils",name:"Alex Example",email:"EXAMPLE@gmail.com",website:"example.org"};
const row={id:"request1",created_at:"2026-12-27T12:00:00Z",...sample,email:"example@gmail.com",kind:"account"};
beforeEach(()=>{
  vi.resetAllMocks();
  for(const [key,value] of Object.entries({VITE_SUPABASE_URL:"https://example.test",SUPABASE_SERVICE_ROLE_KEY:"example",CONTACT_TO_EMAIL:"requests@example.org",RESEND_API_KEY:"test",RESEND_SEGMENT_ID:"segment",CRON_SECRET:"secret"}))vi.stubEnv(key,value);
  for (const fn of Object.values(db)) fn.mockReturnValue(db);
  db.single.mockResolvedValue({data:row});
  db.rpc.mockResolvedValue({data:true});
  db.eq.mockResolvedValue({error:null});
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
  it("stores the request before notifying the Contact inbox and sends no auto reply",async()=>{
    expect(await request("account")).toBe(200);
    expect(db.insert).toHaveBeenCalledWith({...sample,email:row.email,kind:"account"});
    expect(send).toHaveBeenCalledOnce();
    const [mail,options]=send.mock.calls[0];
    expect(mail).toMatchObject({to:"requests@example.org",replyTo:row.email,subject:"Account Request: Example Council"});
    for(const value of [row.email,row.name,row.institution,row.category,row.website,row.created_at])expect(mail.text).toContain(value);
    expect(options.idempotencyKey).toContain(row.id);
    expect(db.update.mock.calls[0][0].notified_at).toBeTruthy();
  });
  it("only confirms a durable brochure request and retries failed staff mail privately",async()=>{
    const brochure={...row,kind:"brochure",website:null};
    db.single.mockResolvedValueOnce({error:true}).mockResolvedValueOnce({data:brochure});
    vi.spyOn(console,"warn").mockImplementation(()=>{});
    expect(await request("brochure")).toBe(503);
    expect(send).not.toHaveBeenCalled();
    send.mockResolvedValueOnce({error:{message:"offline"}});
    expect(await request("brochure",{...sample,website:""})).toBe(200);
    expect(db.insert.mock.calls[1][0]).not.toHaveProperty("website");
    expect(send.mock.calls[0][0].subject).toBe("Brochure Request: Example Council");
    expect(db.update.mock.calls[0][0].notified_at).toBeUndefined();
    expect(await request(null)).toBe(401);
    db.limit.mockResolvedValue({data:[brochure]});
    expect(await request(null,{},"Bearer secret")).toBe(200);
    expect(send.mock.calls[1][1]).toEqual(send.mock.calls[0][1]);
    expect(db.update.mock.calls[1][0].notified_at).toBeTruthy();
  });
  it("reuses the existing Resend list and never sends welcome mail",async()=>{
    contacts.get.mockResolvedValueOnce({error:{statusCode:404}}).mockResolvedValueOnce({data:{id:"existing"}});
    contacts.create.mockResolvedValue({data:{id:"new"}});
    contacts.segments.add.mockResolvedValue({error:null});
    expect(await request("updates")).toBe(200);
    expect(await request("updates")).toBe(200);
    expect(contacts.create).toHaveBeenCalledOnce();
    expect(contacts.create).toHaveBeenCalledWith({email:row.email,unsubscribed:false,segments:[{id:"segment"}]});
    expect(send).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
  });
});
