import {beforeEach,afterEach,describe,it,expect,vi} from "vitest";
import handler from "../api/website.js";
import {receipt} from "../api/_lib/templates.js";
import company from "../src/data/company.json" with {type:"json"};

const db = vi.hoisted(()=>({
  rpc:vi.fn(),from:vi.fn(),insert:vi.fn(),select:vi.fn(),single:vi.fn(),eq:vi.fn(),not:vi.fn(),
  update:vi.fn(),limit:vi.fn(),maybeSingle:vi.fn(),is:vi.fn(),in:vi.fn()
}));
vi.mock("@supabase/supabase-js",()=>({createClient:()=>db}));

beforeEach(()=>{
  vi.resetAllMocks();
  for(const key of Object.values(db)) key.mockReturnValue(db);
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY","test");
  vi.stubEnv("VITE_SUPABASE_URL","https://example.test");
  vi.stubEnv("POSTHOG_DPA_SIGNED","false");
});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals()});

async function post(body,agent="Mobile"){
  const res={status:vi.fn().mockReturnThis(),end:vi.fn(),json:vi.fn(),setHeader:vi.fn()};
  await handler({method:"POST",body,headers:{"content-type":"application/json","user-agent":agent,"x-forwarded-for":"192.0.2.1"}},res);
  return res;
}

describe("website privacy",()=>{
  it("sends only aggregate dimensions to the visit counter and excludes robots and private pages",async()=>{
    const visit={action:"visit",site:"example.com",page:"/contact"};
    expect((await post(visit)).status).toHaveBeenCalledWith(204);
    expect(db.rpc).toHaveBeenCalledWith("count_website_visit",{p_page:"/contact",p_site:"example.com",p_device:"phone"});
    await post(visit,"Googlebot");
    for(const page of ["/unsubscribe","/invite-signup","/login?code=bad","/contact#secret","/inst","/profile"]){
      expect((await post({...visit,page})).status).toHaveBeenCalledWith(400);
    }
    expect(db.rpc).toHaveBeenCalledTimes(1);
  });

  it("requires the EU configuration and signed agreement before recording consent",async()=>{
    const body={action:"accept",version:"1 January 2027"};
    vi.stubEnv("VITE_POSTHOG_KEY","example");
    vi.stubEnv("VITE_POSTHOG_HOST","https://eu.i.posthog.com");
    vi.stubEnv("POSTHOG_PERSONAL_API_KEY","private");
    vi.stubEnv("POSTHOG_PROJECT_ID","123");
    expect((await post(body)).json).toHaveBeenCalledWith({enabled:false});
    vi.stubEnv("POSTHOG_DPA_SIGNED","true");
    db.single.mockResolvedValue({data:{visitor_id:"v",revoke_token:"t",accepted_at:"date"}});
    expect((await post(body)).json).toHaveBeenCalledWith({enabled:true,id:"v",token:"t",date:"date"});
    expect(db.insert).toHaveBeenCalledWith({version:body.version});
    const resume={action:"resume",token:"12345678-1111-4444-9999-111111111111",version:body.version};
    db.maybeSingle.mockResolvedValueOnce({data:{visitor_id:"v"}}).mockResolvedValueOnce({data:null});
    expect((await post(resume)).json).toHaveBeenCalledWith({enabled:true,id:"v"});
    expect((await post(resume)).json).toHaveBeenCalledWith({enabled:false,id:undefined});
    expect(db.is).toHaveBeenCalledWith("withdrawn_at",null);
    vi.stubEnv("VITE_POSTHOG_HOST","https://us.i.posthog.com");
    expect((await post(body)).json).toHaveBeenCalledWith({enabled:false});
  });

  it("withdraws by private token and deletes only the server-selected person's events and recordings",async()=>{
    const token="12345678-1111-4444-9999-111111111111";
    vi.stubEnv("POSTHOG_PERSONAL_API_KEY","private");
    vi.stubEnv("POSTHOG_PROJECT_ID","123");
    db.limit.mockResolvedValue({data:[{visitor_id:"from-database"}]});
    const fetch=vi.fn().mockResolvedValue({ok:true});
    vi.stubGlobal("fetch",fetch);
    expect((await post({action:"withdraw",token,id:"other"})).status).toHaveBeenCalledWith(204);
    expect(db.eq).toHaveBeenCalledWith("revoke_token",token);
    const [url,options]=fetch.mock.calls[0];
    expect(url).toBe("https://eu.posthog.com/api/projects/123/persons/bulk_delete/");
    expect(JSON.parse(options.body)).toEqual({distinct_ids:["from-database"],delete_events:true,delete_recordings:true});
  });

  it.each(["account","contact","updates","brochure"])("shares the same company block in both versions of %s",kind=>{
    const mail=receipt(kind,{name:"Alex",created_at:"2027-01-01T18:30Z"},kind==="updates"?"https://presspaper.ai/unsubscribe#code=sample":null);
    expect(mail.text.endsWith("All Rights Reserved.\n\n"+company.join("\n"))).toBe(true);
    expect(mail.html).toContain("All Rights Reserved.<br><br>"+company.join("<br>"));
    expect(mail.html.includes("Unsubscribe")).toBe(kind==="updates");
  });
});
