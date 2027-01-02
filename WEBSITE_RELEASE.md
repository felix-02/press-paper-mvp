# Website, Emails and Policies

The two files in `allscreens` cover 117 numbered requirements. This is the implementation and release checklist for the 41-page Developer Guide and all 17 reference screens. It supersedes the earlier unsubscribe and policy instructions.

## Release status

- The website changes and migration are local. No remote project was created, moved, paused, published or deleted. No real messages or analytics events were sent.
- The current Supabase region is unverified. Tokyo is the guide's expectation. The local analytics host was set to the US. This version ignores that host and refuses to initialise the SDK without an EU project and the server's agreement flag.
- Keep `VITE_POLICY_DATE` empty in production until the checks below pass. Both policies then keep their previously published wording. Local development previews the supplied January text. Set the date once for both documents using the actual publication day, including a later day if the rollout was delayed.
- If the move is pending, sections 1–7 can ship first with migration 0032. Keep PostHog off and retain the existing public policies until the service changes are verified. The aggregate counter can run separately.

## Deployment configuration

Apply [0032_website_privacy.sql](./supabase/migrations/0032_website_privacy.sql) after 0031. Existing installations should run only pending migrations in order. See [Supabase setup](./SUPABASE_SETUP.md#homepage-and-invitations) for the existing form, segment, sender, service and cron settings. Keep the keys for each environment with its own project.

| Setting | Where and when |
| --- | --- |
| `PUBLIC_SITE_URL=https://presspaper.ai` | Production canonical site. Verify the public domain and that `/unsubscribe` and its API are publicly reachable. The email link always uses the public domain, including when the message originated on staging. |
| `VITE_BACK_SOON=false` | Temporary write freeze. Set true for the maintenance deployment, then false when the target is ready. Use the same value at build time and in Vercel functions. |
| `VITE_POLICY_DATE=` | Leave empty until the release conditions are met. Then use the actual publication date in YYYY-MM-DD format and rebuild. |
| `VITE_POSTHOG_KEY=` | Public project token for the new EU project only. Leave blank until configured. |
| `VITE_POSTHOG_HOST=https://eu.i.posthog.com` | EU ingestion host. |
| `POSTHOG_PROJECT_ID=` | Server only. Numeric EU project ID. |
| `POSTHOG_PERSONAL_API_KEY=` | Server only. Restrict this key to the new project and the permissions needed for [person deletion](https://posthog.com/docs/api/persons). |
| `POSTHOG_DPA_SIGNED=false` | Server only. Enable only after a company representative signs and the other EU settings are verified. |

## Website and mail checklist

| Items | Screens | Local implementation and outstanding checks |
| --- | --- | --- |
| 1.1–1.7 | 01, 02 | [Company footer](./src/components/landing/CompanyFooter.tsx) and [shared wording](./src/data/company.json) preserve UK year, company name, registration number, office and Cookie Settings. Full footers only. |
| 2.1–2.4 | 02 | [Contact](./src/routes/public/Contact.tsx) has the “I have read” line, mandatory unchecked box, new privacy description and policy links. |
| 3.1–3.5 | 01 | [Get Updates](./src/routes/public/Landing.tsx) keeps the lock and adds the second line. The database timestamps both first subscriptions and explicit returns. |
| 4.1–4.4, 5.1–5.3 | 03, 04 | [Institution forms](./src/routes/public/InstitutionRequest.tsx) show the applicable two-line notice 16px below the button. Policy windows preserve input. No additional consent checkbox. |
| 6.1–6.9 | 05 | [Unsubscribe](./src/routes/public/Unsubscribe.tsx) uses a permanent random code in the URL fragment. A read-only lookup prefills the editable address. Direct visits and invalid links return home. Previous GET links redirect to this form. |
| 6.10–6.17 | 05–07 | [API](./api/unsubscribe.js) saves on explicit submission, trims the address and returns a uniform success response. Invalid input and storage errors are distinct. Requests deduplicate case-insensitively. Timestamps are stored as instants. Use Europe/London for display. |
| 6.18–6.21 | 07 | Active suppression starts in the save transaction. Removal from the Resend segment has a retry job. A new Get Updates signup can lift it. Transactional mail remains available. Only a deliberate legacy mail-client one-click POST can submit outside this page. |
| 7.1–7.9 | 08–11 | [Templates](./api/_lib/templates.js) share the company block in HTML and plain text. Early access alone includes the full public unsubscribe URL. The heading now matches the subject. Brochure timing stays bold in HTML. |
| 7.10 | 08–11 | **Provider action required.** In the [Resend sending domain settings](https://resend.com/docs/dashboard/domains/tracking), disable open tracking and click tracking. Inspect a delivered email for tracking pixels or rewritten links. |

Every future update sender must check `public.updates_blocked(email)` with the service role immediately before dispatch. An external broadcast that bypasses the app also needs a fresh suppression check. The job runner retries provider failures through the existing authenticated Vercel cron. Review waiting requests before each campaign.

```sql
select status, count(*) as requests,
       min(requested_at) at time zone 'Europe/London' as oldest_uk
from public.unsubscribe_requests
where rejoined_at is null
group by status;

select visit_day, page, referring_site, device, visits
from public.website_visit_totals
order by visit_day desc, page;

select count(*) as pending_deletions
from public.website_consents
where withdrawn_at is not null and deletion_requested_at is null;
```

## London move · section 8

These are manual operations in the company's projects. Follow the [Supabase backup and restore procedure](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) for the installed CLI version and the project's extensions.

1. **8.1** Record the project reference and actual region from Supabase Project Settings, General. If it already says London (`eu-west-2`), skip the transfer. Do not infer the database region from an edge response.
2. **8.2** Create a company-owned Pro project in London. Check versions, enabled extensions, webhooks, Vault and any encrypted columns before transferring data.
3. **8.3** Deploy with Back Soon on. Pause external writers, campaigns, scheduled processing and old project write access during the final copy. The maintenance screen alone cannot stop a browser already open on an earlier build. Verify writes have stopped.
4. **8.4** Make a protected backup. Restore roles, schema, data, auth records, migration history, sequence positions and any separately exported Vault secrets. Use a private staging copy to exclude the explicitly identified test users and test messages with their associated test records. Keep a count of the exclusions. Preserve genuine password hashes, unsubscribe tokens and suppression records. Never commit exports. Do not run the new-install aggregate over restored data.
5. **8.5** Transfer Storage objects and verify downloads. Recreate Edge Functions, function secrets, redirects, authentication and mail configuration, Realtime publications and scheduled jobs. Reconcile project-bound Storage URLs. Only one project should process pending notifications.
6. **8.6** Compare RLS and permissions. Resolve Security Advisor errors before opening traffic. Use [the read-only comparison script](./scripts/compare-projects.sql) privately on both projects while writes are stopped. Compare every application table count, then reconcile auth, Storage, extensions, Realtime and documented test exclusions.
7. **8.7** Replace `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` with matching London values. [Vercel configuration](./vercel.json) targets `lhr1`. Rebuild, verify the deployed function region, and require fresh logins.
8. **8.8** Test Contact in all three contexts, Get Updates, both institution forms, all four emails, Log In, Forgot Password, Unsubscribe and access controls on the target. Compare counts before introducing new test rows. Verify pending retries. Reopen traffic only after sign-off.
9. **8.9** Isolate the original project from public traffic for seven days. Confirm the backup and recovery plan before permanent deletion. Record the actual old region and deletion date, including the outcome for backups. No deletion has been scheduled.
10. **8.10** If the move is blocked, retain the previous public policies and report what is still outstanding. Keep only one writable source of truth.

From the project root, using protected connection strings supplied in your shell, compare the two reports during the freeze.

```sh
umask 077
report_dir="$(mktemp -d)"
psql "$OLD_DB_URL" --no-psqlrc --tuples-only --no-align --file scripts/compare-projects.sql > "$report_dir/old.txt"
psql "$NEW_DB_URL" --no-psqlrc --tuples-only --no-align --file scripts/compare-projects.sql > "$report_dir/new.txt"
diff -u "$report_dir/old.txt" "$report_dir/new.txt"
```

## Cookies and analytics · section 9

- **9.1–9.7, screens 14 and 15.** The [non-blocking prompt](./src/components/landing/WebsitePrivacy.tsx) offers equally prominent Necessary Only and Accept controls. Scrolling, closing a policy or navigating does not imply consent.
- **9.8–9.14, screens 16 and 17.** Cookie Settings displays Necessary Cookies as Always On, Visit Count on by default and Full Analytics off by default. Only saving or accepting applies switches. The cross discards edits.
- **9.15–9.19.** [Consent handling](./src/lib/websitePrivacy.ts) loads the SDK dynamically after consent and server approval. Choices expire after six calendar months or when the version changes. The first event is `cookies_accepted`. Withdrawal stops collection, removes analytics storage and requests deletion of events and recordings using a server-issued revocation token. The private worker retries unsent requests. Provider acceptance is distinct from final deletion.
- **9.20–9.23.** Input masking, restricted event properties and disabled console and request-body capture apply on the public site. Sensitive routes and account screens are excluded. The old US destination is blocked. The signed-in activity system remains separate.
- **9.24.** [First-party count](./api/website.js) increments a single daily aggregate with a page category, referring host and phone/computer category. It skips known bots and never records an IP, unique visitor ID or individual visit row in the counter.
- **9.25–9.27. Provider actions required.** Create a new company-owned EU project in Frankfurt. Inform the company when ready. Obtain its signed data agreement before allowing collection. Do not import the old data. The US project and its data may be deleted only after written approval.
- **9.28–9.30.** Updated `posthog-js` to 1.469.0. Verify EU project settings for [replay privacy](https://posthog.com/docs/session-replay/privacy), disable IP capture, integrations, advertising and AI features, and set retention to 30 days for replays and one year for other analytics. Confirm replay is enabled for the public site only. Restrict the deletion key to the EU project.
- **9.31–9.32.** Public-site checks found only `presspaper-cookies` after Necessary Only and `ph_` items in local and session storage after Accept. A theme selection and Supabase authentication may store their existing preferences or session. No extra public-site storage was observed in the tested flows.
- **9.33–9.37.** Verify a clean browser before choosing, persistence of Necessary Only across reloads, EU-only requests and masked replay after Accept, removal after withdrawal, and unchanged daily totals when Visit Count is off. Inspect the real EU project to confirm deletion and masking. Local checks used simulated provider endpoints.

## Policy publication · sections 10 and 11

**10.1–10.9 and 11.1–11.7, screens 12 and 13.** Both [policy texts](./src/components/landing/Policies.tsx) follow pages 35, 36 and 39. Check `/#privacy` and `/#cookie` on phone and desktop. Both dialogs scroll internally and link to Cookie Settings. Preserve the same actual publication date for both.

The release conditions are a verified UK database, a working public unsubscribe flow, email tracking disabled, and analytics either disabled or consent-gated. Confirm the operational retention periods and provider settings against the supplied text. Set `VITE_POLICY_DATE` only when ready to publish both policies together.

## Verification record

Local checks used temporary PostgreSQL data, intercepted browser traffic and simulated provider responses. They covered an upgrade with existing data, repeat migrations, case-insensitive unsubscribe, edited addresses, duplicate requests, opt-in renewal, visit counts, policy tables and links, retained input, phone and desktop layouts, the four email renders and consent storage.

Still needed on the target deployment are real email delivery, replies, Gmail, Outlook and Apple Mail rendering on phone and desktop, the live unsubscribe link, production database and analytics verification and the company approvals above.
