// Only server-issued visitor IDs can be deleted. Never take a PostHog identifier
// from a public request, or send our private revocation token to PostHog.
export function analyticsReady() {
  const env = process.env;
  return env.POSTHOG_DPA_SIGNED === "true" && !!env.VITE_POSTHOG_KEY &&
    env.VITE_POSTHOG_HOST === "https://eu.i.posthog.com" &&
    !!env.POSTHOG_PERSONAL_API_KEY && /^\d+$/.test(env.POSTHOG_PROJECT_ID);
}

export async function retryDeletions(db,token) {
  const {POSTHOG_PERSONAL_API_KEY:key,POSTHOG_PROJECT_ID:project} = process.env;
  if (!key || !/^\d+$/.test(project)) return;
  let query = db.from("website_consents").select("visitor_id").not("withdrawn_at","is",null)
    .is("deletion_requested_at",null);
  if (token) query = query.eq("revoke_token",token);
  const {data,error} = await query.limit(50);
  if (error) throw error;
  if (!data.length) return;
  const ids = data.map(row=>row.visitor_id);
  const response = await fetch("https://eu.posthog.com/api/projects/"+project+"/persons/bulk_delete/",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(5000),
    headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},
    body:JSON.stringify({distinct_ids:ids,delete_events:true,delete_recordings:true})
  });
  if (!response.ok) throw Error("Deletion pending");
  const saved = await db.from("website_consents").update({deletion_requested_at:new Date().toISOString()})
    .in("visitor_id",ids);
  if (saved.error) throw saved.error;
}
