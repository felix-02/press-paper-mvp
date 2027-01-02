# Supabase and Vercel setup

## 1. Apply the schema

For a new project, run [presspaper_all_migrations.sql](./presspaper_all_migrations.sql) in the Supabase SQL Editor. It contains migrations `0001` through `0034` in order.

For an existing project, apply only the individual files after its current migration version, in order. If an institute sees `permission denied for function valid_release_extras`, run [0025_release_extras_permissions.sql](./supabase/migrations/0025_release_extras_permissions.sql) by itself in the Supabase SQL Editor.

- `0015_security_hardening.sql` replaces broad legacy grants, hardens invitation and organisation authority, adds abuse limits, and requires duplicate active owners to be reconciled.
- `0016_super_admin_moderation.sql` adds account/post moderation, admin-only read and mutation RPCs, activity and audit logs, safe Realtime publication, and removes the obsolete verification token.
- [0017_invite_hardening.sql](./supabase/migrations/0017_invite_hardening.sql) adds single-use, email-locked 30-minute invitations and resolves pgcrypto in both supported schemas.
- [0018_engagement_and_catalogue.sql](./supabase/migrations/0018_engagement_and_catalogue.sql) adds release engagement, catalogue data, and organisation logo storage.
- [0019_release_files.sql](./supabase/migrations/0019_release_files.sql) adds saved categories and ordered media, audio and attachments. Apply it before deploying the publishing form. The migration creates the private `release-files` bucket and ties file reads to release visibility.
- [0020_profile_images.sql](./supabase/migrations/0020_profile_images.sql) supplies existing profile photos to release, comment, roster, and administration views.
- [0021_reader_profiles.sql](./supabase/migrations/0021_reader_profiles.sql) adds editable reader usernames and storage for reader profile photos.
- [0022_reader_activity.sql](./supabase/migrations/0022_reader_activity.sql) adds each reader's private activity timeline and restores older interactions from retained source rows.
- [0023_org_verification_details.sql](./supabase/migrations/0023_org_verification_details.sql) lets active team members read their organisation's verified domain and approval date.
- [0024_lock_org_category.sql](./supabase/migrations/0024_lock_org_category.sql) locks the organisation category after initial setup.
- [0025_release_extras_permissions.sql](./supabase/migrations/0025_release_extras_permissions.sql) lets signed-in publishers execute the release files and categories validator when saving a post.
- [0026_org_release_types.sql](./supabase/migrations/0026_org_release_types.sql) saves the owner's selection of release types for the whole team. Existing releases keep their types.
- [0027_custom_org_release_types.sql](./supabase/migrations/0027_custom_org_release_types.sql) lets owners add, pause and remove release types for their organisation. Apply it after `0026` before deploying the updated Profile editor. It preserves existing selections and release labels.
- [0028_reader_workspace.sql](./supabase/migrations/0028_reader_workspace.sql) adds private reader preferences, a shared category list, directory and watchlist queries, and optional Ask AI preparation and quota storage. Apply it after `0027` and before deploying the reader interface. Existing accounts keep their names, releases, watchlists and history. See the [reader checklist](./READER_GUIDE_COVERAGE.md) for the service settings.

Before applying `0015` to established data, reconcile duplicate active owners:

```sql
select institution_slug, count(*)
from public.org_members
where role = 'owner' and status = 'active'
group by institution_slug
having count(*) > 1;
```

The migration intentionally stops if this query returns rows.

## Homepage and invitations

For an existing database already at 0028, apply these files in order on the test project. The combined setup file is for a new database only.

1. [0029_topic_catalogue.sql](./supabase/migrations/0029_topic_catalogue.sql) adds the subject IDs and hierarchy, converts existing interest labels, and checks release and interest selections. This preserves old posts. An author editing a published release without categories must select one. Drafts may have none.
2. [0030_institution_requests.sql](./supabase/migrations/0030_institution_requests.sql) adds private request storage, a server rate limit and a signup guard. Deploy the matching invitation client in the same rollout. Older clients do not send the invite token.
3. [0031_small_fixes.sql](./supabase/migrations/0031_small_fixes.sql) adds private contact and subscriber storage, delivery jobs and the public profile type lookup. It removes client access to reactions and preserves the existing records.
4. [0032_website_privacy.sql](./supabase/migrations/0032_website_privacy.sql) adds unsubscribe requests, active suppressions, opt-in renewal, aggregate visit counts and consent withdrawal. Deploy the API and client together. Follow the [website release steps](./WEBSITE_RELEASE.md) before enabling the policies and analytics.
5. [0033_institution_stats_read.sql](./supabase/migrations/0033_institution_stats_read.sql) lets signed-in users read the organisation slug and follower count for the dashboard and analytics. The row policy in 0002 still applies.
6. [0034_reader_permissions.sql](./supabase/migrations/0034_reader_permissions.sql) grants signed-in readers the operations used for saves, follows, watchlists and comments. Apply this file alone if the database is at 0033. Existing row policies continue to control access. Neither permissions migration requires a data transfer.

Keep Supabase email registration enabled for invitations. The database checks the invited email and token against a pending team invitation or an active platform invitation. The existing confirmed-email acceptance flow still controls membership. Public requests create no password, account or invitation. Existing users sign in at `/login`. Use the privileged SQL bootstrap for the first administrator.

Set these variables in the test Vercel project for the server function. Use the same Resend account and segment as the original landing page. Never expose the service key or Resend and cron secrets through a `VITE_` variable.

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` | Existing project and public client configuration |
| `SUPABASE_SERVICE_ROLE_KEY` | Server access to the rate limit and private request inbox |
| `RESEND_API_KEY` | Permission to manage contacts and segments and send confirmation and staff emails |
| `RESEND_SEGMENT_ID` | Existing contact segment, with `RESEND_AUDIENCE_ID` as the legacy fallback |
| `CONTACT_TO_EMAIL` and `FROM_EMAIL` | Staff inbox and verified sender address. Customer replies go to `info@presspaper.ai` |
| `PUBLIC_SITE_URL` | Canonical site origin. Early access mail always links to the public `https://presspaper.ai/unsubscribe` page |
| `CRON_SECRET` | Bearer secret for the daily retry job |

Run `vercel dev` for local function testing where the Vercel CLI and test credentials are configured. The standalone Vite server serves the frontend only. The test deployment is intended for `press-paper-mvp.vercel.app`. Use an isolated test database before enabling invite-only registration. Do not deploy to the public domain until Presspaper approves the policies and verifies all three test submissions.

### Confirmations and delivery checks

- Contact messages are stored in `public.contact_messages`. A unique reference appears on the screen and in both emails. The old app issued random references without storing them. The sequence uses PP-0000 through PP-0999 and then PP-10000 onwards to avoid reissuing any of the old numbers.
- Account and brochure requests are stored in `public.institution_requests`. Filter by `kind` in the privileged console. Each new request gets a confirmation. Staff still verify accounts, issue invitations and send the personalised brochure manually within 3 to 5 working days. Existing requests do not receive retroactive confirmations.
- Get Updates checks both `public.early_access_subscribers` and the existing Resend list. An existing member gets the same thank-you screen without a second email. An email link opens the prefilled form. Only submitting that form records a new opt-out. The private `public.unsubscribe_requests` table suppresses the address immediately while the server removes it from the segment. A fresh Get Updates signup can end the suppression. With no segment configured it sets the contact's global unsubscribe flag. Use the original segment to keep other lists separate.
- A successful save creates separate delivery jobs for the customer and staff. The server tries both immediately. The Vercel cron calls `GET /api/requests` with the bearer secret daily at 06:15 UTC. It can retry up to ten pending jobs, including unsubscribe operations. Failed or interrupted jobs become eligible again after ten minutes.

Run this read-only query from the privileged SQL editor to check pending jobs without displaying message text or email addresses.

```sql
select kind, audience, submission_id, last_attempt, next_attempt, last_error
from public.form_mail_jobs
where sent_at is null
order by next_attempt;
```

A populated `sent_at` means the provider accepted the operation. Check Resend's email events for actual delivery, a bounce or suppression. On staging, send from all three contact forms, request verification, request a brochure and join the early access list. Compare the reference in both inboxes, reply to confirm delivery to `info@presspaper.ai`, and check the unsubscribe form with a test address. Disable open and click tracking for the Resend sending domain.

For future topic changes edit `src/data/categories.json`, retaining existing IDs. Set `retired` to true to withdraw a category. Run `node scripts/category-seed.mjs` and save the generated SQL as the next data migration. The two-level topic catalogue is independent of the 24 institution types on the homepage and the institution’s own profile category.

## 2. Bootstrap the global super admin

The fastest path is [scripts/bootstrap_accounts.sql](./scripts/bootstrap_accounts.sql): edit the emails/password at the top if needed and run it in the SQL Editor. It idempotently creates (or repairs) a confirmed super-admin account, a normal reader account, and a verified institution owner — ready to sign in immediately. Change the bootstrap password after first login.

If old test data (follows or saves pointing at content that no longer exists) shows phantom institutions in reader sidebars, run [scripts/cleanup_orphaned_data.sql](./scripts/cleanup_orphaned_data.sql) once to purge it.

To grant admin manually instead: create and confirm a dedicated individual account first. Do not reuse an institution owner or member account: the global administrator is an independent platform identity. In the SQL Editor, using a privileged database connection, grant admin authority to that exact UUID:

```sql
update public.profiles
set is_admin = true
where id = '<confirmed-auth-user-uuid>';
```

Do not expose a browser endpoint that changes `is_admin`. Super-admin accounts are protected from browser moderation, and an admin cannot archive or ban itself.

The administrator uses the shared `/login` form. The legacy `/admin/login` address redirects there. The application keeps that session in the standalone platform console and redirects it away from organisation and reader workspaces.

## 3. Configure Auth

Keep email confirmation enabled. Institution and team invitations require the confirmed account email to match the invited address.

Add the local and deployed login/recovery URLs in Supabase Auth URL configuration, for example:

```text
http://localhost:5173/login
http://localhost:5173/reset-password
https://your-domain.example/login
https://your-domain.example/reset-password
```

## 4. Configure browser variables

Set these in local `.env` and the Vercel build environment:

```dotenv
VITE_APP_MODE=live
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

The anon key is expected in the browser; RLS and checked RPCs enforce authorization. Never place a service-role key in a `VITE_` variable.

Optional analytics:

```dotenv
VITE_POSTHOG_KEY=phc_xxx
VITE_POSTHOG_HOST=https://us.i.posthog.com
```

Autocapture and session recording are disabled. Application activity is also written to the bounded Supabase activity stream for admin supervision; sensitive-looking metadata keys are rejected.

## 5. Deploy Edge Functions (AI summaries + translation)

AI summaries and translation require Edge Functions in the same Supabase
project as `VITE_SUPABASE_URL`. A `404 NOT_FOUND` from the function endpoint
means it needs to be deployed to that project. Until deployment, readers can
still view the original release and its source summary.

To enable these features:

```bash
# once: npm install -g supabase && supabase login
supabase link --project-ref <your-project-ref>
supabase secrets set GEMINI_API_KEY=your_key      # aistudio.google.com/apikey
supabase secrets set GEMINI_MODEL=gemini-3.5-flash
supabase functions deploy summarize
supabase functions deploy translate
```

Translation defaults to `gemini-3.5-flash-lite`. Set
`GEMINI_TRANSLATION_MODEL` in Edge Function secrets to override it.
A custom `GEMINI_MODEL` also applies to translation when that override is
unset. The shared setup value `gemini-3.5-flash` applies to summaries.

Verify from the dashboard (Edge Functions → summarize / translate → Logs)
or by opening any release while signed in: the Summary panel switches from
"Source summary" to "AI-generated", and every language in the Translate menu
(all 68 are validated against the function's allowlist) returns translated
text.

JWT verification remains enabled. Both functions revalidate the caller, enforce request/output bounds and timeouts, and use the shared Postgres quota function.

## 6. Configure Vercel runtime variables

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
PUBLIC_SITE_URL=https://your-domain.example
```

`PUBLIC_SITE_URL` controls canonical, Open Graph, and sitemap URLs. `vercel.json` supplies the SPA fallback, `/r/:id`, `/sitemap.xml`, CSP, frame, MIME, referrer, permissions, and transport headers.

## 7. Staging checklist

- Confirm a normal account cannot see an admin link, is redirected away from `/admin`, and receives permission errors from admin RPCs.
- Confirm an admin login opens `/admin` and can page through users, institutions, posts, activity, and audit entries.
- Ban and archive test accounts; verify protected reads/writes stop and recovery restores access.
- Archive/delete a published post; verify it leaves open feeds after reconciliation and disappears from public/share/sitemap reads. Recover it and verify access returns.
- Publish from a verified institution; verify the reader chip appears through Realtime or polling and loads the buffered releases on click.
- Exercise institution invitation, owner approval, team roles, drafts, publishing, comments, saves, follows, watchlists, logout, password recovery, and deep-link refresh.
- Verify both light and dark themes on desktop and mobile layouts.

Database backups, gateway rate controls, signup bot protection, and operational alerting remain deployment responsibilities.
