import { database,fail,uuid } from "./_lib/forms.js";
import { analyticsReady,retryDeletions } from "./_lib/privacy.js";
import website from "../src/data/website.json" with {type:"json"};

function referringSite(input) {
  if (typeof input !== "string" || input.length>253 || !/^[a-z0-9.-]+$/i.test(input)) return "";
  if (!input.includes(".") || /^[\d.]+$/.test(input)) return "";
  return input.toLowerCase();
}

export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if (req.method!=="POST") return res.status(405).end();
  if (!req.headers["content-type"]?.startsWith("application/json")) return fail(res,415);
  if (req.headers["sec-fetch-site"]==="cross-site") return fail(res,403);
  if (process.env.VITE_BACK_SOON === "true") return fail(res,503);
  const {action,page,site,token,version} = req.body || {};
  try {
    if (action === "visit") {
      if (!website.pages.includes(page)) return fail(res,400);
      const agent = req.headers["user-agent"] || "";
      if (!agent || /bot|spider|crawl|headless|preview|lighthouse|slurp|facebookexternalhit|curl|wget|pingdom|uptimerobot/i.test(agent)) {
        return res.status(204).end();
      }
      const {error} = await database().rpc("count_website_visit",{
        p_page:page,p_site:referringSite(site),p_device:/mobi|android|iphone/i.test(agent) ? "phone" : "computer"
      });
      if (error) throw error;
      return res.status(204).end();
    }
    if (action==="resume" && version===website.version && typeof token==="string" && uuid.test(token)) {
      if (!analyticsReady()) return res.status(200).json({enabled:false});
      const {data,error} = await database().from("website_consents").select("visitor_id")
        .eq("revoke_token",token).eq("version",version).is("withdrawn_at",null).maybeSingle();
      if (error) throw error;
      return res.status(200).json({enabled:!!data,id:data?.visitor_id});
    }
    if (action==="accept" && version===website.version) {
      if (!analyticsReady()) return res.status(200).json({enabled:false});
      const {data,error} = await database().from("website_consents").insert({version})
        .select("visitor_id,revoke_token,accepted_at").single();
      if (error) throw error;
      return res.status(200).json({enabled:true,id:data.visitor_id,token:data.revoke_token,date:data.accepted_at});
    }
    if (action==="withdraw" && typeof token==="string" && uuid.test(token)) {
      const db = database();
      const {error} = await db.from("website_consents").update({withdrawn_at:new Date().toISOString()})
        .eq("revoke_token",token).is("withdrawn_at",null);
      if (error) throw error;
      await retryDeletions(db,token).catch(()=>console.warn("Analytics deletion queued for retry"));
      return res.status(204).end();
    }
    return fail(res,400);
  } catch {
    return fail(res,503);
  }
}
