# Presspaper individual workspace

See the [Small Fixes guide](./SMALL_FIXES_COVERAGE.md) for the current contact confirmation, public profile, Ask AI and reaction behaviour.

This tracks the 80-page **Presspaper User Side Developer Guide** against the local implementation. The two checklists on pages 79 and 80 contain 156 numbered items across 13 sections. The numbering jumps from 5.4 to 5.6. The written rules take precedence over illustrative content and red callouts.

## Reading the checklist

“Done” refers to code in this workspace. “Done in UI” covers the Ask AI states checked with simulated responses. The app defaults to the pre-service design on page 26. The external processing work under 4.12 is still outstanding. No production data, email or AI service was used in testing.

| Guide pages | Reference | Where it is used |
| --- | --- | --- |
| 1–3 | Scope, instructions and contents | Individual accounts. Example users, institutions and numbers stay out of the app. |
| 4–5 | Design rules, spacing, icons and accessibility | [Shared CSS](./src/index.css), [reader styles](./src/components/reader/reader.css), [dialogs and page states](./src/components/reader/UI.tsx) |
| 6 | S1–S3, Releases | [Page headings](./src/components/dashboard/Panels.tsx), [reader filters](./src/components/reader/Filters.tsx) |
| 7 | S4–S7, Profile | [Shared details](./src/components/common/DetailRows.tsx), [reader picture editor](./src/components/reader/PictureWindow.tsx), existing organisation styles |
| 8 | S8–S10, Publish | [Type choices](./src/lib/useReleaseTypes.ts), [shared categories](./src/lib/useCategories.ts), [Publish fields](./src/routes/institution/PublishFields.tsx) |
| 9 | S11–S12, Settings | [Settings.tsx](./src/routes/institution/Settings.tsx) |
| 10 | S13, account menu | [TopBar.tsx](./src/components/shells/TopBar.tsx) |
| 11 | S14, contact form | [Contact.tsx](./src/routes/institution/Contact.tsx) |
| 12–77 | Before, After and close-up screens | The numbered sections below identify the main implementation file for each item. |
| 78 | Routes, permissions, ordering, persistence and service limits | [Routes](./src/App.tsx), [reader session](./src/components/reader/ReaderSession.tsx), [data helpers](./src/lib/reader.ts), [migration 0028](./supabase/migrations/0028_reader_workspace.sql) |
| 79–80 | Checklists | Sections 1–7 and 8–13 below |

## Rollout and service dependencies

- Apply [0028_reader_workspace.sql](./supabase/migrations/0028_reader_workspace.sql) after 0027 before deploying this frontend. The combined SQL script is only for a new database. The migration preserves existing profiles, releases, activity history and list names. It assigns no usernames. New or renamed lists use the naming rules on page 57.
- The shared category table supplies the publisher and reader screens. Existing typed tags still render on releases. Only catalogue categories appear in selectors. UK place suggestions use a bundled [GeoNames extract](./public/uk-places-LICENSE.txt).
- The personal Activity view and its page visit recording are removed. Existing product analytics, moderation logs and release view counts remain separate.
- Email stays read-only under 11.17. A new address and a 24-hour confirmation link require the email-change service. Contact Us uses the existing contact endpoint, marks the subject as Individual and waits for acceptance.
- Ask AI stays off unless the server has `ASK_AI_ENABLED=true`, a trusted HTTPS `READER_AI_URL`, a server-only `READER_AI_KEY` and the app’s Supabase settings. Keep it off until both preparation and answering are available. The existing publisher workflow makes no external request.
- For 4.12, a trusted worker still needs to process [the pending release versions](./supabase/migrations/0028_reader_workspace.sql) in `reader_ai_pending`. Extract each document by page and transcribe audio by time, preserving the order of each file kind. Store this material, three suggested questions and three to five summary points in `reader_ai_material` for that release and source version. Changes to the publication version invalidate stale results. Readers cannot query the preparation data directly.
- The [server adapter](./api/reader-ai.js) checks the reader and public version via `reader_ai_context`. Its daily limit defaults to 30 questions per reader, resets on the UK date and can be set with the PostgreSQL setting `app.reader_questions_per_day`. The external service receives `releaseId`, `version`, `question` and `previous`. It must use only that version’s heading, subheading, overview and prepared files. Return `found`, `answer` and `sources`. Each source has a type and label. Documents use a zero-based file index and one-based page. Audio uses a zero-based file index and time in seconds. The UI resolves links from the release and official website. Missing answers use the fixed copy on page 24.

## Local verification

- Production build and 71 automated tests, including [reader filtering](./src/lib/readerFilters.test.ts) and [AI switch and source validation](./api/reader-ai.test.js).
- Simulated reader sessions in Chrome across 15 views and states at 1440 px in light and dark, with narrower checks at 820, 390 and 320 px. Also checked existing institution pages at those widths. Visual comparison was manual and used simulated data.
- Exercised navigation, scroll restoration, loading more releases, filters, undo, list creation and removal, duplicate names, profile validation, unsaved changes, picture cropping, interests, empty states, contact retry, failed save, follow and reaction rollbacks, translated content and English reset, and the gated AI panel.
- Applied the migration sequence to an isolated PostgreSQL-compatible PGlite database with test auth identities. Reapplied 0028 and checked optional usernames, duplicate rejection, private preferences and lists, publication visibility, removal of archived entries from results, and separate question limits.

## Numbered checks

### 1. Left Bar · pages 12–15

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 1.1 | Done | Watchlists link | [SidebarIndividual.tsx](./src/components/shells/SidebarIndividual.tsx) |
| 1.2 | Done | Profile link | [SidebarIndividual.tsx](./src/components/shells/SidebarIndividual.tsx) |
| 1.3 | Done | Five recently used lists and counts | [ReaderSession.tsx](./src/components/reader/ReaderSession.tsx) |
| 1.4 | Done | Create Watchlist | [Watchlists.tsx](./src/components/reader/Watchlists.tsx) |
| 1.5 | Done | Eight recent follows and verified logos | [AuthProvider.tsx](./src/auth/AuthProvider.tsx) |
| 1.6 | Done | Contact Us | [SidebarIndividual.tsx](./src/components/shells/SidebarIndividual.tsx) |
| 1.7 | Done | Collapse preference | [AppShell.tsx](./src/components/shells/AppShell.tsx) |
| 1.8 | Done | Compact Watchlists and Profile icons | [SidebarIndividual.tsx](./src/components/shells/SidebarIndividual.tsx) |
| 1.9 | Done | Compact Contact Us icon | [SidebarIndividual.tsx](./src/components/shells/SidebarIndividual.tsx) |

### 2. Top Bar · pages 16–17

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 2.1 | Done | Removed separate theme shortcut | [TopBar.tsx](./src/components/shells/TopBar.tsx) |
| 2.2 | Done | Release notification rows | [TopBar.tsx](./src/components/shells/TopBar.tsx) |
| 2.3 | Done | Empty notifications | [TopBar.tsx](./src/components/shells/TopBar.tsx) |
| 2.4 | Done | Account menu and appearance controls | [TopBar.tsx](./src/components/shells/TopBar.tsx) |

### 3. Release Cards · pages 18–23

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 3.1 | Done | Media at the left, gallery controls and video | [ReleaseFiles.tsx](./src/components/release/ReleaseFiles.tsx) |
| 3.2 | Done | Attribution and UK date | [reader.ts](./src/lib/reader.ts) |
| 3.3 | Done | Audio and document counts | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 3.4 | Done | AI Summary button | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 3.5 | Done | Removed Discuss | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 3.6 | Done | Ask AI button | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 3.7 | Done | Type and category pills above heading | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 3.8 | Done | Compact media and text | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 3.9 | Done | Immediate Save and undo | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 3.10 | Done | Multi-list menu and create with release | [Watchlists.tsx](./src/components/reader/Watchlists.tsx) |
| 3.11 | Done | Removed overflow menu | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 3.12 | Done | Text-only cards for releases without media | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 3.13 | Done | Views and comments link | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 3.14 | Done | Compact card tags | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |

### 4. Ask AI and Summary · pages 24–26

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 4.1 | Done in UI | Release-specific conversation | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.2 | Done in UI | Responsive panel, send and keyboard controls | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.3 | Done in UI | Suggested questions | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.4 | Done in UI | Answer with source navigation | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.5 | Done in UI | Missing answer and official website | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.6 | Done in UI | Reading indicator and send lock | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.7 | Done in UI | Retry the same question | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.8 | Done in UI | Summary and follow-up questions | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.9 | Done in UI | Close and retain conversation during the session | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.10 | Done for current service state | Server switch and Coming Soon | [reader-ai.js](./api/reader-ai.js) |
| 4.11 | Done for current service state | Publisher subheading under Summary | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 4.12 | Pending provider | Server adapter, daily quota and preparation storage | [reader-ai.js](./api/reader-ai.js) |

### 5. Home · pages 27–29

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 5.1 | Done | Home heading | [Home.tsx](./src/routes/individual/Home.tsx) |
| 5.2 | Done | Removed feed tabs | [Home.tsx](./src/routes/individual/Home.tsx) |
| 5.3 | Done | Removed trending topics | [Home.tsx](./src/routes/individual/Home.tsx) |
| 5.4 | Done | Removed suggestion sidebar | [Home.tsx](./src/routes/individual/Home.tsx) |
| 5.6 | Done | Followed releases and batches of 20 | [Feed.tsx](./src/components/reader/Feed.tsx) |
| 5.7 | Done | End of feed and Explore | [Home.tsx](./src/routes/individual/Home.tsx) |
| 5.8 | Done | Ranked first-visit suggestions | [Institutions.tsx](./src/components/reader/Institutions.tsx) |

### 6. Release Page · pages 30–34

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 6.1 | Done | Return to previous results and scroll position | [reader.ts](./src/lib/reader.ts) |
| 6.2 | Done | Institution and Follow | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 6.3 | Done | Category links | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 6.4 | Done | Summary rail | [FullRelease.tsx](./src/routes/individual/FullRelease.tsx) |
| 6.5 | Done | Searchable language menu and original English | [LanguageMenu.tsx](./src/components/common/LanguageMenu.tsx) |
| 6.6 | Updated | Overview, media and comments order | [FullRelease.tsx](./src/routes/individual/FullRelease.tsx) |
| 6.7 | Done | Action row | [FullRelease.tsx](./src/routes/individual/FullRelease.tsx) |
| 6.8 | Done | Share and Copy Link feedback | [ShareMenu.tsx](./src/components/common/ShareMenu.tsx) |
| 6.9 | Done | Audio player | [ReaderFiles.tsx](./src/components/reader/ReaderFiles.tsx) |
| 6.10 | Done | Document opening and download | [ReaderFiles.tsx](./src/components/reader/ReaderFiles.tsx) |
| 6.11 | Updated | Coming Soon card | [Assistant.tsx](./src/components/reader/Assistant.tsx) |
| 6.12 | Retired | Reactions retained privately | [0031_small_fixes.sql](./supabase/migrations/0031_small_fixes.sql) |
| 6.13 | Done | Comment dates, Reply and Remove | [CommentThread.tsx](./src/components/release/CommentThread.tsx) |
| 6.14 | Done | Removed attachments button | [FullRelease.tsx](./src/routes/individual/FullRelease.tsx) |

### 7. Explore · pages 35–42

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 7.1 | Done | Explore heading | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 7.2 | Done | Removed description | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 7.3 | Done | Single shared category selection | [useCategories.ts](./src/lib/useCategories.ts) |
| 7.4 | Done | Follow without removing suggestion tiles immediately | [Institutions.tsx](./src/components/reader/Institutions.tsx) |
| 7.5 | Done | Interest and local discovery | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 7.6 | Done | Compact release cards with Follow | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 7.7 | Done | Empty category | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 7.8 | Done | See All carries category | [Institutions.tsx](./src/components/reader/Institutions.tsx) |
| 7.9 | Done | Release type chooser | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 7.10 | Done | Publication dates | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 7.11 | Done | Add Interests shortcut | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 7.12 | Done | Multi-category directory filter | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 7.13 | Done | Institution or release tag matching | [Institutions.tsx](./src/components/reader/Institutions.tsx) |
| 7.14 | Done | Institutions to Follow | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 7.15 | Done | Institution search | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 7.16 | Done | Alphabetical rows in groups of 50 | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 7.17 | Done | Removed obsolete category warning | [Explore.tsx](./src/routes/individual/Explore.tsx) |

### 8. Institution Page · pages 43–48

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 8.1 | Done | Back | [ReaderInstitution.tsx](./src/routes/individual/ReaderInstitution.tsx) |
| 8.2 | Done | Institution details and Follow | [ReaderInstitution.tsx](./src/routes/individual/ReaderInstitution.tsx) |
| 8.3 | Done | Removed separate website button | [ReaderInstitution.tsx](./src/routes/individual/ReaderInstitution.tsx) |
| 8.4 | Done | Follower and release counts | [ReaderInstitution.tsx](./src/routes/individual/ReaderInstitution.tsx) |
| 8.5 | Done | Releases and About only | [ReaderInstitution.tsx](./src/routes/individual/ReaderInstitution.tsx) |
| 8.6 | Done | Institution release search | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 8.7 | Done | Chosen type order and Other | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 8.8 | Done | Category filter | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 8.9 | Done | Date filter | [readerFilters.ts](./src/lib/readerFilters.ts) |
| 8.10 | Done | About rows for available details | [DetailRows.tsx](./src/components/common/DetailRows.tsx) |
| 8.11 | Done | Removed duplicate facts | [ReaderInstitution.tsx](./src/routes/individual/ReaderInstitution.tsx) |
| 8.12 | Done | Compact cards and empty results | [Feed.tsx](./src/components/reader/Feed.tsx) |

### 9. Saved · pages 49–54

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 9.1 | Done | Saved heading | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 9.2 | Done | Removed Watchlists tab | [Saved.tsx](./src/routes/individual/Saved.tsx) |
| 9.3 | Done | Result count and Clear Filters | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 9.4 | Done | Unsave with in-place undo | [Saved.tsx](./src/routes/individual/Saved.tsx) |
| 9.5 | Done | Search | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 9.6 | Done | Combined filters | [readerFilters.ts](./src/lib/readerFilters.ts) |
| 9.7 | Done | Sort By | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 9.8 | Done | Active filter and clear control | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 9.9 | Done | No Matching Releases | [UI.tsx](./src/components/reader/UI.tsx) |
| 9.10 | Done | No Saved Releases | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 9.11 | Done | Category choices | [useCategories.ts](./src/lib/useCategories.ts) |
| 9.12 | Done | Searchable institution choices | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 9.13 | Done | Release types and Other | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 9.14 | Done | Publication date ranges | [readerFilters.ts](./src/lib/readerFilters.ts) |

### 10. Watchlists · pages 55–61

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 10.1 | Done | Removed tabs | [WatchlistView.tsx](./src/routes/individual/WatchlistView.tsx) |
| 10.2 | Done | Watchlists heading | [WatchlistView.tsx](./src/routes/individual/WatchlistView.tsx) |
| 10.3 | Done | Create Watchlist | [WatchlistView.tsx](./src/routes/individual/WatchlistView.tsx) |
| 10.4 | Done | Recent list rows and counts | [WatchlistView.tsx](./src/routes/individual/WatchlistView.tsx) |
| 10.5 | Done | Back to Watchlists | [WatchlistView.tsx](./src/routes/individual/WatchlistView.tsx) |
| 10.6 | Done | Open list heading and count | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 10.7 | Done | Search, filters and Recently Added | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 10.8 | Done | Remove only from this list | [ReaderSession.tsx](./src/components/reader/ReaderSession.tsx) |
| 10.9 | Done | Compact cards | [ReleaseCard.tsx](./src/components/release/ReleaseCard.tsx) |
| 10.10 | Done | Create dialog | [Watchlists.tsx](./src/components/reader/Watchlists.tsx) |
| 10.11 | Done | Rename dialog | [Watchlists.tsx](./src/components/reader/Watchlists.tsx) |
| 10.12 | Done | Delete confirmation | [Watchlists.tsx](./src/components/reader/Watchlists.tsx) |
| 10.13 | Done | Empty and duplicate names | [Watchlists.tsx](./src/components/reader/Watchlists.tsx) |
| 10.14 | Done | No Watchlists | [WatchlistView.tsx](./src/routes/individual/WatchlistView.tsx) |
| 10.15 | Done | No Releases in This Watchlist | [Filters.tsx](./src/components/reader/Filters.tsx) |
| 10.16 | Done | Removed decorative icons on rows | [WatchlistView.tsx](./src/routes/individual/WatchlistView.tsx) |

### 11. Profile · pages 62–72

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 11.1 | Done | Profile heading | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.2 | Done | Removed grey cover | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.3 | Done | Removed bio | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.4 | Done | Identity and joined date | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.5 | Done | Following count link | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.6 | Done | Removed saved and list counts | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.7 | Done | Removed old actions | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.8 | Done | Personal Details | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.9 | Done | Inline editing and unsaved changes | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.10 | Done | Update Picture with positioning, zoom and 512 px crop | [PictureWindow.tsx](./src/components/reader/PictureWindow.tsx) |
| 11.11 | Done | Initial and Add Picture | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.12 | Done | Image type and size validation | [PictureWindow.tsx](./src/components/reader/PictureWindow.tsx) |
| 11.13 | Done | Year of Birth | [ProfileFields.tsx](./src/components/reader/ProfileFields.tsx) |
| 11.14 | Done | UK Town or City and place code | [ProfileFields.tsx](./src/components/reader/ProfileFields.tsx) |
| 11.15 | Done | Profession choices | [ProfileFields.tsx](./src/components/reader/ProfileFields.tsx) |
| 11.16 | Done | Field errors and username checks | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.17 | Done for current service state | Email locked until confirmation service is available | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.18 | Done | Editable Interests | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.19 | Done | Following directory | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 11.20 | Done | Empty Following | [Explore.tsx](./src/routes/individual/Explore.tsx) |
| 11.21 | Done | Add controls for missing values | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.22 | Done | Add Interests | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.23 | Done | Removed profile tabs and visit history UI | [analytics.ts](./src/lib/analytics.ts) |
| 11.24 | Done | Save Changes | [Profile.tsx](./src/routes/individual/Profile.tsx) |
| 11.25 | Done | Removed former edit window | [Profile.tsx](./src/routes/individual/Profile.tsx) |

### 12. Settings · page 73

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 12.1 | Done | Settings from the account menu | [TopBar.tsx](./src/components/shells/TopBar.tsx) |
| 12.2 | Done | Individual account and password actions | [Settings.tsx](./src/routes/institution/Settings.tsx) |
| 12.3 | Done | Shared System, Light and Dark preferences | [Settings.tsx](./src/routes/institution/Settings.tsx) |

### 13. Contact Us · pages 74–77

| Item | Status | Change | Main file |
| --- | --- | --- | --- |
| 13.1 | Done | Contact Us navigation | [SidebarIndividual.tsx](./src/components/shells/SidebarIndividual.tsx) |
| 13.2 | Done | Contact Us heading | [Contact.tsx](./src/routes/institution/Contact.tsx) |
| 13.3 | Done | Removed FAQ for readers | [App.tsx](./src/App.tsx) |
| 13.4 | Done | Locked sender and Individual subject marker | [Contact.tsx](./src/routes/institution/Contact.tsx) |
| 13.5 | Done | Missing field errors | [Contact.tsx](./src/routes/institution/Contact.tsx) |
| 13.6 | Done | Retry with retained text | [Contact.tsx](./src/routes/institution/Contact.tsx) |
| 13.7 | Done | Accepted message and reset | [Contact.tsx](./src/routes/institution/Contact.tsx) |
| 13.8 | Done | Removed Back link | [Contact.tsx](./src/routes/institution/Contact.tsx) |
| 13.9 | Done | Removed redundant help prompt | [Contact.tsx](./src/routes/institution/Contact.tsx) |
