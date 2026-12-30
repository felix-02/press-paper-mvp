# Presspaper · Final changes and homepage

This checklist covers the 59 homepage items and 107 signed-in items. “Done” describes the local implementation. The deployment steps and live email checks remain open. The numbers below refer to the developer guides, with the same screen numbers as the two All Screens PDFs.

The [Small Fixes guide](./SMALL_FIXES_COVERAGE.md) supersedes the original email, profile filter, release, contact and homepage instructions where they differ.

## What needs confirmation

- The referenced `Presspaper-Developer-Files.zip` was unavailable. All 38 decorative chart images come from the supplied final screens 5 and 6. They are PNGs extracted at the embedded resolution. Compare them to the original SVGs when available. The interface does not request statistics for those cards.
- The 30 main subjects and 385 specific names come from page 24 of the final guide. The app uses stable lowercase IDs derived from these names, including the IDs shown in the guide. Compare `src/data/categories.json` with the missing source JSON before writing these IDs to a live database. Preserve any IDs already in use.
- Both forms use `public.institution_requests`. Each request belongs to either the account or brochure list through the `kind` column. Only the server has application access. Existing Resend contacts stay in the current list.
- The Privacy Policy and Cookie Policy text comes from the original Presspaper landing page dated 12 June 2026. Presspaper needs to review coverage of the two request forms. The supplied cookie table also has two placeholder cookie names.
- The guide calls for deployment to the test site first. No remote deployment, Supabase change or real email has been made. See [setup](SUPABASE_SETUP.md#homepage-and-invitations) for the migration order and environment variables.

## Local checks

- Reviewed all 27 homepage guide pages and nine homepage references. Reviewed all 41 final guide pages and 16 final screen references.
- Checked the desktop layout at 1440 pixels, tablet at 820 pixels and mobile at 390 and 320 pixels in Chrome. Spot-checked the homepage at intermediate widths and the account screens in both themes. Browser checks used simulated users, releases, Supabase responses and email requests.
- Checked homepage links, focus and keyboard selection, slider end stops, form validation, failed submissions, retained input and confirmation states. The new preview image is a capture of the homepage header and headline.
- Checked the institution preview, inactive actions, opening a release and returning, both tabs, mobile overflow, dashboard empty state, both sets of 19 images and an absence of statistics requests on locked pages.
- Checked category requirements, five selections, replacing a parent, interest search, save and discard, Explore, the four-column index, tag navigation and grouped filters.
- Ran the migrations against an isolated PostgreSQL instance with test users and old data. Checked reader privacy, retained interests, archived releases, authenticated publishing, invited and uninvited signups, rate limiting, and restricted access to requests.
- TypeScript, Vitest and production build passed. The dependency audit in `npm run check` reported 14 findings. Review these separately before releasing.

## Visual references and shared files

| Reference | Implementation |
|---|---|
| Homepage 1–3 | `Landing.tsx`, `PrelaunchChrome.tsx`, `marketing.css`, `Requests.tsx`, `institutionKinds.json` |
| Homepage 4–9 | `InstitutionRequest.tsx`, `Requests.tsx`, `marketing.css`, `api/requests.js` |
| Final 1–2 | `ReaderInstitution.tsx`, `ReleaseCard.tsx`, `FullRelease.tsx`, `reader.css` |
| Final 3–6 | `Dashboard.tsx`, `Pro.tsx`, `pro.css`, `public/card-pictures/` |
| Final 7–9 | `Publish.tsx`, `TopicPicker.tsx`, `topics.css` |
| Final 10–12 | `individual/Profile.tsx`, `TopicPicker.tsx`, `topics.css` |
| Final 13–16 | `Explore.tsx`, `Filters.tsx`, `readerFilters.ts`, `reader.css` |

## Homepage developer guide

### 1 · Homepage

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 1.1 | Header | Done | `src/components/landing/PrelaunchChrome.tsx` |
| 1.2 | Remove signup from header | Done | `src/components/landing/PrelaunchChrome.tsx` |
| 1.3 | Remove theme switch | Done | `src/components/landing/PrelaunchChrome.tsx` |
| 1.4 | Two labels | Done | `src/routes/public/Landing.tsx` |
| 1.5 | Headline | Done | `src/routes/public/Landing.tsx` |
| 1.6 | Newspaper line | Done | `src/routes/public/Landing.tsx` |
| 1.7 | Remove globe | Done | `src/components/landing/PrelaunchGlobe.tsx (removed)` |
| 1.8 | Remove old hero authentication links | Done | `src/routes/public/Landing.tsx` |
| 1.9 | For Institutions | Done | `src/routes/public/Landing.tsx` |
| 1.10 | For People | Done | `src/routes/public/Landing.tsx` |
| 1.11 | Remove What Is It | Done | `src/routes/public/Landing.tsx` |
| 1.12 | Remove Who It’s For | Done | `src/routes/public/Landing.tsx` |
| 1.13 | Statement | Done | `src/routes/public/Landing.tsx` |
| 1.14 | Institutions introduction | Done | `src/routes/public/Landing.tsx` |
| 1.15 | 24 cards | Done | `src/routes/public/Landing.tsx` |
| 1.16 | Slider arrows | Done | `src/routes/public/Landing.tsx` |
| 1.17 | People introduction | Done | `src/routes/public/Landing.tsx` |
| 1.18 | Updates box | Done | `src/routes/public/Landing.tsx` |
| 1.19 | Closing section | Done | `src/routes/public/Landing.tsx` |
| 1.20 | Footer line | Done | `src/components/landing/PrelaunchChrome.tsx` |
| 1.21 | Footer links and year | Done | `src/components/landing/PrelaunchChrome.tsx` |

### 2 · Institution categories

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 2.1 | Order | Done | `src/data/institutionKinds.json` |
| 2.2 | Card contents and icons | Done | `src/routes/public/Landing.tsx` |
| 2.3 | Shared list | Done | `src/data/institutionKinds.json` |

### 3 · Get Updates

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 3.1 | Initial card | Done | `src/routes/public/Landing.tsx` |
| 3.2 | Invalid email | Done | `src/routes/public/Landing.tsx` |
| 3.3 | Thank You | Done | `src/routes/public/Landing.tsx` |
| 3.4 | Save to the existing list and confirm new subscribers | Updated by Small Fixes 1.9–1.14 | `api/requests.js` |

### 4 · Create an Institution Account

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 4.1 | Heading and line | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.2 | Invite-only note | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.3 | Remove public password field | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.4 | Your Name | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.5 | Official Email | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.6 | Submit for Verification | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.7 | Log In | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.8 | Institution Name | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.9 | Category | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.10 | Official Website | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.11 | Required fields line | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.12 | Two-column menu | Done | `src/routes/public/InstitutionRequest.tsx` |
| 4.13 | Empty field errors | Done | `src/lib/publicRequests.js` |
| 4.14 | Website and email errors | Done | `src/lib/publicRequests.js` |
| 4.15 | Send failure | Done | `src/components/landing/Requests.tsx` |
| 4.16 | Sending state | Done | `src/components/landing/Requests.tsx` |

### 5 · Verification in Progress

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 5.1 | Confirmation | Done | `src/routes/public/InstitutionRequest.tsx` |
| 5.2 | Back to Homepage | Done | `src/routes/public/InstitutionRequest.tsx` |
| 5.3 | Save five answers and notify staff | Done · live delivery pending | `api/requests.js` |
| 5.4 | No automatic account or invite | Done | `supabase/migrations/0030_institution_requests.sql` |

### 6 · Request Personalised Brochure

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 6.1 | Heading and line | Done | `src/routes/public/InstitutionRequest.tsx` |
| 6.2 | Four fields | Done | `src/routes/public/InstitutionRequest.tsx` |
| 6.3 | Required fields line | Done | `src/routes/public/InstitutionRequest.tsx` |
| 6.4 | Request Brochure | Done | `src/routes/public/InstitutionRequest.tsx` |
| 6.5 | Shared category menu | Done | `src/routes/public/InstitutionRequest.tsx` |
| 6.6 | Thank You | Done | `src/routes/public/InstitutionRequest.tsx` |
| 6.7 | Back to Homepage | Done | `src/routes/public/InstitutionRequest.tsx` |
| 6.8 | Save four answers and notify staff | Done · live delivery pending | `api/requests.js` |

### 7 · Log In

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 7.1 | Create an account destination | Done | `src/routes/public/Login.tsx` |
| 7.2 | Keep shared login | Done | `src/routes/public/Login.tsx` |
| 7.3 | Redirect public signup and enforce invitations | Done | `src/App.tsx, src/auth/AuthProvider.tsx and 0030` |

## Final changes developer guide

### 1 · Left bar

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 1.1 | Analytics Pro | Done | `src/components/shells/SidebarInstitution.tsx` |
| 1.2 | Audience Pro | Done | `src/components/shells/SidebarInstitution.tsx` |
| 1.3 | Both links remain active | Done | `src/components/shells/SidebarInstitution.tsx` |
| 1.4 | Collapsed tooltips | Done | `src/components/shells/NavItem.tsx` |
| 1.5 | Existing navigation | Done | `src/components/shells/SidebarInstitution.tsx` |

### 2 · View Public Profile

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 2.1 | Open in the same tab | Done | `src/routes/institution/Profile.tsx` |
| 2.2 | Back to Profile | Done | `src/routes/individual/ReaderInstitution.tsx` |
| 2.3 | Shared top card | Done | `src/routes/individual/ReaderInstitution.tsx` |
| 2.4 | Remove separate Visit website | Done | `src/routes/individual/ReaderInstitution.tsx` |
| 2.5 | Remove explanation | Done | `src/routes/individual/ReaderInstitution.tsx` |
| 2.6 | Follower and release counts | Done | `src/routes/individual/ReaderInstitution.tsx` |
| 2.7 | Inert Follow | Done | `src/components/reader/Institutions.tsx` |
| 2.8 | Releases and About | Done | `src/routes/individual/ReaderInstitution.tsx` |
| 2.9 | Search and filters | Done | `src/components/reader/Filters.tsx and src/lib/readerFilters.ts` |
| 2.10 | Release card | Done | `src/components/release/ReleaseCard.tsx` |
| 2.11 | Inert action row | Done | `src/components/release/ReleaseCard.tsx` |
| 2.12 | Profile highlight | Done | `src/components/shells/SidebarInstitution.tsx` |
| 2.13 | Reader release layout and Back | Done | `src/routes/individual/FullRelease.tsx` |
| 2.14 | Published data only | Done | `src/routes/individual/ReaderInstitution.tsx` |
| 2.15 | About fields | Done | `src/routes/individual/ReaderInstitution.tsx` |
| 2.16 | Empty and filtered states | Done | `src/components/reader/Filters.tsx and src/lib/readerFilters.ts` |

### 3 · Dashboard

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 3.1 | Heading and New Release | Done | `src/routes/institution/Dashboard.tsx` |
| 3.2 | Four all-time metrics | Done | `src/lib/useInstitutionStats.ts` |
| 3.3 | Remove Drafts tile | Done | `src/routes/institution/Dashboard.tsx` |
| 3.4 | Remove performance graph | Done | `src/routes/institution/Dashboard.tsx` |
| 3.5 | Remove top performers | Done | `src/routes/institution/Dashboard.tsx` |
| 3.6 | Remove status breakdown | Done | `src/routes/institution/Dashboard.tsx` |
| 3.7 | Remove content breakdown | Done | `src/routes/institution/Dashboard.tsx` |
| 3.8 | Full-width recent list | Done | `src/routes/institution/Dashboard.tsx` |
| 3.9 | UK time | Done | `src/routes/institution/Dashboard.tsx` |
| 3.10 | View All | Done | `src/routes/institution/Dashboard.tsx` |
| 3.11 | No Releases Yet | Done | `src/routes/institution/Dashboard.tsx` |
| 3.12 | Leave space below | Done | `src/routes/institution/Dashboard.tsx` |

### 4 · Analytics

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 4.1 | Heading and status | Done | `src/components/dashboard/Pro.tsx` |
| 4.2 | Remove six tiles | Done | `src/components/dashboard/Pro.tsx` |
| 4.3 | Remove graph | Done | `src/components/dashboard/Pro.tsx` |
| 4.4 | Remove type performance | Done | `src/components/dashboard/Pro.tsx` |
| 4.5 | Remove engagement breakdown | Done | `src/components/dashboard/Pro.tsx` |
| 4.6 | Remove top releases | Done | `src/components/dashboard/Pro.tsx` |
| 4.7 | Your Institution | Done | `src/components/dashboard/Pro.tsx` |
| 4.8 | Reach and Timing | Done | `src/components/dashboard/Pro.tsx` |
| 4.9 | Reading and Understanding | Done | `src/components/dashboard/Pro.tsx` |
| 4.10 | Impact and Comparison | Done | `src/components/dashboard/Pro.tsx` |
| 4.11 | Locked card artwork | Partial · PNG artwork | `public/card-pictures/ and src/components/dashboard/Pro.tsx` |
| 4.12 | Inert cards | Done | `src/components/dashboard/Pro.tsx` |
| 4.13 | Static illustrations | Done | `public/card-pictures/ and src/components/dashboard/Pro.tsx` |
| 4.14 | Preserve original reports and data | Done | `src/App.tsx and src/components/dashboard/Pro.tsx` |
| 4.15 | Group heading | Done | `src/components/dashboard/Pro.tsx` |

### 5 · Audience

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 5.1 | Heading and status | Done | `src/components/dashboard/Pro.tsx` |
| 5.2 | Remove five tiles | Done | `src/components/dashboard/Pro.tsx` |
| 5.3 | Your Institution | Done | `src/components/dashboard/Pro.tsx` |
| 5.4 | Audience Profile | Done | `src/components/dashboard/Pro.tsx` |
| 5.5 | Audience Behaviour | Done | `src/components/dashboard/Pro.tsx` |
| 5.6 | Forecast and Gaps | Done | `src/components/dashboard/Pro.tsx` |
| 5.7 | Regional Penetration | Done | `src/components/dashboard/Pro.tsx` |
| 5.8 | Reuse locked cards | Partial · PNG artwork | `public/card-pictures/ and src/components/dashboard/Pro.tsx` |
| 5.9 | Preserve original reports and data | Done | `src/App.tsx and src/components/dashboard/Pro.tsx` |

### 6 · Category list

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 6.1 | Two levels and source IDs | Partial · original IDs unconfirmed | `src/data/categories.json` |
| 6.2 | Shared catalogue | Done | `src/lib/useCategories.ts` |
| 6.3 | Legacy eight categories | Done | `src/lib/useCategories.ts` |
| 6.4 | Category and Interests terms | Done | `src/lib/useCategories.ts` |
| 6.5 | Parent matches descendants | Done | `src/lib/useCategories.ts` |
| 6.6 | Alphabetical order | Done | `src/data/categories.json` |
| 6.7 | Stable identifiers and retirement | Done | `supabase/migrations/0029_topic_catalogue.sql` |
| 6.8 | Keep institution type separate | Done | `src/routes/individual/ReaderInstitution.tsx` |
| 6.9 | Display historical free text | Done | `src/lib/useCategories.ts` |

### 7 · Publish

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 7.1 | Inline picker | Done | `src/components/common/TopicPicker.tsx` |
| 7.2 | Required and count | Done | `src/components/common/TopicPicker.tsx` |
| 7.3 | Main list | Done | `src/components/common/TopicPicker.tsx` |
| 7.4 | Specific options | Done | `src/components/common/TopicPicker.tsx` |
| 7.5 | Selected chips | Done | `src/components/common/TopicPicker.tsx` |
| 7.6 | Live Preview | Done | `src/routes/institution/Publish.tsx` |
| 7.7 | Search | Done | `src/components/common/TopicPicker.tsx` |
| 7.8 | No Matching Categories | Done | `src/components/common/TopicPicker.tsx` |
| 7.9 | Five-item limit | Done | `src/components/common/TopicPicker.tsx` |
| 7.10 | Required before publishing | Done | `src/routes/institution/Publish.tsx` |
| 7.11 | Parent or specific | Done | `src/lib/useCategories.ts` |
| 7.12 | Close and dismiss | Done | `src/components/common/TopicPicker.tsx` |
| 7.13 | Other fields unchanged | Done | `src/routes/institution/Publish.tsx` |
| 7.14 | Draft and legacy handling | Done | `supabase/migrations/0029_topic_catalogue.sql` |

### 8 · Profile interests

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 8.1 | Modal | Done | `src/components/common/TopicPicker.tsx` |
| 8.2 | Save and cancel | Done | `src/routes/individual/Profile.tsx` |
| 8.3 | Interest card | Done | `src/routes/individual/Profile.tsx` |
| 8.4 | Edit and Add Interests | Done | `src/routes/individual/Profile.tsx` |
| 8.5 | Search | Done | `src/components/common/TopicPicker.tsx` |
| 8.6 | Chosen chips | Done | `src/components/common/TopicPicker.tsx` |
| 8.7 | Main list | Done | `src/components/common/TopicPicker.tsx` |
| 8.8 | No Matching Interests | Done | `src/components/common/TopicPicker.tsx` |
| 8.9 | Specific options and All | Done | `src/components/common/TopicPicker.tsx` |
| 8.10 | Unlimited or none | Done | `src/components/common/TopicPicker.tsx` |
| 8.11 | Grouped results | Done | `src/components/common/TopicPicker.tsx` |
| 8.12 | Keep existing choices | Done | `supabase/migrations/0029_topic_catalogue.sql` |

### 9 · Explore and filters

| Item | Requirement | Local status | Implementation |
|---|---|---|---|
| 9.1 | Personalised first row | Done | `src/routes/individual/Explore.tsx` |
| 9.2 | All Categories link | Done | `src/routes/individual/Explore.tsx` |
| 9.3 | Second row | Done | `src/routes/individual/Explore.tsx` |
| 9.4 | Institutions to Follow | Done | `src/components/reader/Institutions.tsx` |
| 9.5 | Latest Releases | Done | `src/routes/individual/Explore.tsx` |
| 9.6 | Linked release tags | Done | `src/components/release/ReleaseCard.tsx` |
| 9.7 | No interests | Done | `src/routes/individual/Explore.tsx` |
| 9.8 | Category index and Back | Done | `src/routes/individual/Explore.tsx` |
| 9.9 | Search categories | Done | `src/routes/individual/Explore.tsx` |
| 9.10 | Main category links | Done | `src/routes/individual/Explore.tsx` |
| 9.11 | Specific links | Done | `src/routes/individual/Explore.tsx` |
| 9.12 | No Matching Categories | Done | `src/routes/individual/Explore.tsx` |
| 9.13 | Grouped counts and matching | Done | `src/components/reader/Filters.tsx and src/lib/readerFilters.ts` |
| 9.14 | Selected state and clear | Done | `src/components/reader/Filters.tsx and src/lib/readerFilters.ts` |
| 9.15 | No Releases Yet | Done | `src/routes/individual/Explore.tsx` |
