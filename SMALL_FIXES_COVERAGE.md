# Presspaper Small Fixes

The [Website, Emails and Policies update](./WEBSITE_RELEASE.md) supersedes the early access title, unsubscribe behaviour, policy wording and company footer below.

This checklist follows the 31 pages of `Small-Fixes-Developer-Guide.pdf` and the 13 examples in `Small-Fixes-All-Screens.pdf`. The 69 entries below describe the local implementation. [Rollout steps and mail checks](./SUPABASE_SETUP.md#homepage-and-invitations) cover the database, Vercel and Resend.

## 1. Emails · screens 01–04

[Templates](./api/_lib/templates.js) · [delivery](./api/_lib/formMail.js) · [unsubscribe](./api/unsubscribe.js) · [form handling](./api/_lib/forms.js)

| Item | Implementation |
| --- | --- |
| 1.1 | All four receipts use a 640px white card with black header, grey page and inline table styles. On phones, the card has 16px gutters and 24px inner padding. Details stack. |
| 1.2 | Contact heading reads “We Have Received Your Message”. |
| 1.3 | The contact table shows the saved reference, optional subject, full message with line breaks and UK submission time. |
| 1.4 | Contact promises a reply within 1 to 2 working days. |
| 1.5 | All receipts sign off with “Kind regards,” and “Presspaper Support”. |
| 1.6 | The footer uses “Stay Informed. Stay Ahead.” and “All Rights Reserved.” |
| 1.7 | Contact explains that replies include the reference. |
| 1.8 | Greetings use the submitted name or the signed-in sender shown in the form. The API verifies the account and uses its email. |
| 1.9 | The early access heading reads “You are on the List”. |
| 1.10 | Removed the product explanation. |
| 1.11 | Removed the early access timing box. |
| 1.12 | New subscribers get the shorter early access copy. Existing addresses receive the normal website confirmation with no duplicate mail. |
| 1.13 | Early access and brochure receipts use “Have a question? Reply to this email.” |
| 1.14 | Early access explains the source of the email and includes an opaque one-click unsubscribe link and mail headers. |
| 1.15 | Account requests get “Verification in Progress” and acknowledgement of the details received. |
| 1.16 | Both institution forms include institution, category and UK submission time. Verification also includes website. Empty fields are omitted. |
| 1.17 | Verification explains the manual check, invitation and possible follow-up. |
| 1.18 | The brochure heading reads “Your Personalised Brochure”. |
| 1.19 | The brochure confirmation gives the 3 to 5 working day timeframe. Presspaper sends the brochure manually. |
| 1.20 | Email and website copyright years use Europe/London at delivery or render time. |
| 1.21 | Subjects are “PP-…: We Have Received Your Message”, “You are on the Early Access List”, “Institution Account: Verification in Progress” and “Personalised Brochure Request”. |

Every receipt has a matching plain text version. HTML escapes form content. Customer replies go to info@presspaper.ai. The staff message and customer receipt have separate retry records. The original invitation and account creation rules remain in place.

## 2. Message Sent · screens 05–08

[Shared confirmation](./src/components/common/MessageSent.tsx) · [form hook](./src/lib/contact.ts) · [Contact endpoint](./api/contact.js) · [migration](./supabase/migrations/0031_small_fixes.sql)

| Item | Implementation |
| --- | --- |
| 2.1 | All three forms display the real saved reference below the heading. |
| 2.2 | The centred tick uses a 30px icon and 60px disc. |
| 2.3 | Website confirmation uses the centred 27px “Message Sent” heading. |
| 2.4 | Send Another Message resets the fields and submission identifier. |
| 2.5 | The institution confirmation is shared with the other forms. |
| 2.6 | A database sequence and unique constraint issue references for contact messages only. The old random range stays reserved. |
| 2.7 | Failed saves keep the input and display an error. Failed mail remains queued after a successful save. Repeated submissions use a stable ID. |
| 2.8 | The form title and icon disappear after success. |
| 2.9 | Removed the second response-time message from the success state. |
| 2.10 | Website confirmation includes the outlined reset button. |

## 3. Website Contact · screen 05

[Contact](./src/routes/public/Contact.tsx) · [styles](./src/index.css) · [website footer](./src/components/landing/PrelaunchChrome.tsx)

| Item | Implementation |
| --- | --- |
| 3.1 | Updated the invitation to send a question, suggestion or partnership opportunity. |
| 3.2 | Removed the introductory instruction beneath Send Us a Message. |
| 3.3 | Response Time now reads “We usually reply within 1 to 2 working days.” |
| 3.4 | Checkbox and both capitalised policy links share a line. Each link opens its policy. |
| 3.5 | Send Message now uses the shared primary button, full field width and 50px height, with the arrow inline. |
| 3.6 | The small lock and 13px privacy line sit together in the centre. |
| 3.7 | The shared website and public footers use the current UK year and capitalised copyright. |
| 3.8 | Preserved the four fields, contact details, navigation, legal and social links. |

## 4. Log In · screen 09

[Login](./src/routes/public/Login.tsx)

| Item | Implementation |
| --- | --- |
| 4.1 | Welcome Back |
| 4.2 | Log In to Your Presspaper Account |
| 4.3 | Forgot Password? |
| 4.4 | Log In |
| 4.5 | Create an Account |
| 4.6 | Kept existing sign-in, password reset and account creation behaviour. |

## 5. Create an Institution Account · screen 10

[Institution form](./src/routes/public/InstitutionRequest.tsx) · [request handler](./api/requests.js)

| Item | Implementation |
| --- | --- |
| 5.1 | Removed “Free for Every Institution” from this form. |
| 5.2 | The note sits 24px below the heading. All five fields retain their order. |
| 5.3 | Submit for Verification saves the request and queues the confirmation for Official Email. |

## 6. Public profile · screen 11

[Profile](./src/routes/individual/ReaderInstitution.tsx) · [filters](./src/components/reader/Filters.tsx) · [type options](./src/lib/useReleaseTypes.ts)

| Item | Implementation |
| --- | --- |
| 6.1 | All Types uses the profile order, then Other, with public release counts. |
| 6.2 | Each visit retrieves the current options including custom and paused types. |
| 6.3 | Removed and one-off labels count under Other. Each release keeps its original label. |
| 6.4 | Unused types remain in grey with a zero count. |
| 6.5 | Readers and View Public Profile use the same lookup. Search, category and date controls are unchanged. |

## 7. Release · screen 12

[Release page](./src/routes/individual/FullRelease.tsx) · [Ask AI](./src/components/reader/Assistant.tsx) · [database permissions](./supabase/migrations/0031_small_fixes.sql)

| Item | Implementation |
| --- | --- |
| 7.1 | Ask AI sits between Summary and Translate. It has a 12px Coming Soon pill and a disabled 42px placeholder with an accessible label. |
| 7.2 | Removed the emoji row from both release layouts. |
| 7.3 | Comments now follow the release content and documents directly. |
| 7.4 | Preserved Summary and Translate. |
| 7.5 | Removed reaction controls and counts. The migration blocks client writes and filters reaction events before activity pagination. Old records remain stored. |
| 7.6 | Feed Ask AI opens the Coming Soon panel. |

## 8. Homepage · screen 13

[Homepage](./src/routes/public/Landing.tsx) · [slider styling](./src/components/landing/marketing.css) · [document metadata](./index.html)

| Item | Implementation |
| --- | --- |
| 8.1 | Removed the newspaper line and rules from the hero. |
| 8.2 | A 34px strip spans the viewport immediately below the top bar. |
| 8.3 | “The Modern Day Newspaper” and “Built for the Age of Artificial Intelligence” repeat in 13px medium Inter. |
| 8.4 | Round 4px dots separate the phrases. One group measures 690px. |
| 8.5 | The CSS loop translates left by one group at 45px per second. |
| 8.6 | Hover pauses the loop. Reduced motion stops it. Screen readers get one copy. |
| 8.7 | The hero reserves 34px for the strip and centres the badges and headline. |
| 8.8 | Phones use the same strip, text and speed. |
| 8.9 | The strip is non-interactive and appears on the homepage only. |
| 8.10 | The homepage tab reads “Presspaper”. The existing favicon and share metadata remain. |

## Verification

- Local Chrome checks covered all 13 examples using test data and intercepted form submissions, including both account themes, contact errors, reset, filter order, phone layouts, policy links and reduced motion. Browser rendering verified the emails at 1440 and 390 pixels.
- The supplied folder contained the two PDFs. The slider follows page 29's dimensions and timing. The reference video was unavailable.
- Database checks used temporary PostgreSQL data. API tests simulated Supabase and Resend. No live form was submitted and no remote database was changed.
- Live checks remain for all six submissions, receipt and staff delivery, replies to info@presspaper.ai, unsubscribe and Gmail, Outlook and Apple Mail on desktop and phone. Confirm one reference across the Contact screen and both inboxes.
