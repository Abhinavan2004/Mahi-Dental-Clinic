# MAHIDENTAL CARE

**Transforming Smiles. Transforming Lives.**

An interactive dental studio built with Next.js, TypeScript, React, Tailwind CSS, Three.js, React Three Fiber, Drei, Framer Motion and GSAP. Production hosting uses Cloudflare Workers with D1 for clinic data and R2 for private reports and the Next.js cache. Firebase Authentication provides email-link sign-in.

## Run locally

Install Node.js 22.12 or later and npm. From this project folder:

```sh
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Set the Firebase client values in `.env.local` to enable email-link sign-in locally. For local D1/R2-backed API development, configure Wrangler bindings and local secrets as described in [Cloudflare setup](#cloudflare-and-firebase-setup).

The educational studio runs without backend credentials. Its 3D atlas, treatment guides, dental problem explorer and smile preview do not upload patient photos or send them to MAHI AI.

## Features

| Destination | Function |
| --- | --- |
| Explore Your Teeth | Rotate the arch, open the jaw, switch numbering systems, isolate teeth, highlight tooth families and view cross-sections. |
| 3D Treatment Theatre | Browse 26 guides in 12 categories, play or scrub stages, compare geometry and read patient information sources. |
| Dental Problem Explorer | Explore 10 example concerns. It does not assess an individual patient. |
| Digital Smile Designer | Preview a local photo or sample image. Photos remain in the browser and are not uploaded or saved. |
| MAHI AI | Local educational guide in English, Telugu and Hindi; optional general questions to OpenAI when configured. |
| Book Appointment / Patient Portal | Firebase email-link sign-in, appointment booking, cancel/reschedule, charts, treatment plans, bills, receipts, aftercare and private reports. |
| Team sign-in | Patient directory, care assignments, scheduling, invoices, report uploads, clinic content, audit history and dentist-reviewed aftercare. |

Clinic content, prices, address, tour media, testimonials and gallery items appear only after an administrator publishes them. There are no sample patients or pretend confirmations.

## Cloudflare and Firebase setup

1. Create a Firebase project. Enable **Email/Password** and **Email link (passwordless sign-in)** in Authentication, and add the production and local origins to the authorized domains. Set the four `NEXT_PUBLIC_FIREBASE_*` values in `.env.local` and in the Cloudflare build environment. Email-link sign-in must be opened in the same browser where it was requested.
2. Create the Cloudflare D1 database and the two R2 buckets:

   ```sh
   npx wrangler d1 create mahidental-care
   npx wrangler r2 bucket create mahidental-care-reports
   npx wrangler r2 bucket create mahidental-care-next-cache
   ```

   Put the D1 database ID returned by Wrangler in `wrangler.jsonc`, and replace `FIREBASE_PROJECT_ID` with the Firebase project ID. The report bucket is private; downloads are streamed only after server-side access checks.
3. Apply the schema to local development and production:

   ```sh
   npx wrangler d1 migrations apply mahidental-care --local
   npx wrangler d1 migrations apply mahidental-care --remote
   ```

   `migrations/0001_clinic.sql` creates the D1 schema. Back up the database before applying future migrations.
4. Copy `.env.example` to `.env.local` for the public Firebase client settings. Copy `.dev.vars.example` to `.dev.vars` and fill in the server settings for local development. Set production secrets with Wrangler:

   ```sh
   npx wrangler secret put CRON_SECRET
   npx wrangler secret put OPENAI_API_KEY
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put EMAIL_FROM
   npx wrangler secret put WHATSAPP_ACCESS_TOKEN
   ```

   Add `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME`, `WHATSAPP_TEMPLATE_LANGUAGE` and `WHATSAPP_GRAPH_VERSION` as Wrangler variables when WhatsApp is enabled. Configure a verified Resend sender and an approved WhatsApp template. Keep `.dev.vars` and all secrets out of source control.
5. Deploy through Cloudflare Workers:

   ```sh
   npm run preview
   npm run deploy
   ```

   The Worker runs OpenNext, and its daily Cron Trigger invokes the protected appointment notification queue. Attach the production domain under the Worker’s **Domains & Routes** settings to serve it through Cloudflare DNS and CDN. The Worker needs `CRON_SECRET` set before notification delivery is enabled. `npm run cf-typegen` refreshes Cloudflare binding types.
6. Sign in with the first verified administrator account once so the app creates its profile. Then grant that Firebase UID administrator access in D1:

   ```sql
   INSERT INTO team (user_id, role)
   VALUES ('<firebase-user-uid>', 'admin');
   ```

   Administrators can add verified dentists. A dentist must sign in once before an administrator associates the Firebase UID and dentist roster ID:

   ```sql
   INSERT INTO team (user_id, role, dentist_id)
   VALUES ('<firebase-user-uid>', 'dentist', '<dentist-id>');
   ```

## Environment and data migration

| Setting | Purpose |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase web client configuration; available in the browser. |
| `FIREBASE_PROJECT_ID` | Cloudflare Worker variable used to validate Firebase ID tokens. |
| `CRON_SECRET` | Worker secret protecting the scheduled notification endpoint. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Optional server-only MAHI AI integration; model defaults to `gpt-4.1-mini`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional server-only email delivery settings. |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME`, `WHATSAPP_TEMPLATE_LANGUAGE`, `WHATSAPP_GRAPH_VERSION` | Optional WhatsApp Business Cloud API settings. |

This code change replaces the Supabase runtime; it does **not** copy existing Supabase users, appointments, clinic records, content, or report files into Firebase, D1 or R2. Before switching a live clinic, plan and verify a separately controlled export/import and identity-mapping process, then test access using synthetic accounts. Do not delete the old database or storage until the migration is reconciled and approved.

## Patient data, access and notifications

- The API verifies Firebase ID tokens and enforces patient, administrator and assigned-dentist access before reading or changing D1 data. Firebase UIDs are the application identity keys; staff roles are granted only through the D1 `team` table.
- Appointment slot uniqueness is enforced in D1. Booking, rescheduling and cancellation write notification outbox entries with the appointment change. The Worker processes pending email and opted-in WhatsApp notifications daily; ambiguous WhatsApp sends are marked uncertain for operator reconciliation.
- Patient reports are stored in the private R2 bucket with a 10 MB limit for JPEG, PNG and PDF. Access is checked on every download and recorded in the D1 audit log. R2 report objects are not public URLs.
- Patient charts, bookings, report links and clinical content are not sent to OpenAI. MAHI AI sends only a general question and published public clinic facts, with `store=false` and a D1-backed per-IP rate limit.
- Emergency guidance points visitors to professional care. Educational guides cannot diagnose or prescribe. The project has not undergone an independent clinical or privacy assessment.

## Source layout

```text
app/                    Homepage, metadata and visual styling
components/             Interactive studio, booking, patient and staff screens
data/clinical.json      Procedure guides, references and example concerns
lib/                    Firebase client, clinic API, D1 access and education
migrations/             Ordered Cloudflare D1 migrations
pages/api/              Server-only clinic, report, OpenAI and notification APIs
public/models/          Original optimized Blender models and 3D viewer
scripts/models/         Editable geometry generator and Three.js scene source
wrangler.jsonc           Cloudflare Worker, D1 and R2 bindings
cloudflare-worker.mjs    OpenNext fetch handler and scheduled notification trigger
```

The Blender generation script and editable viewer source are included. Run `blender --background --python scripts/models/create_models.py` from the project root to regenerate the models. For changes to the bundled viewer, run `npx esbuild scripts/models/dental-scene.js --bundle --format=iife --minify --outfile=public/models/dental-scene.js`.

## Verify

```sh
npm run check
npm run build
npx esbuild scripts/verify-studio.mjs --bundle --platform=node --outfile=.next/verify-studio.cjs
node .next/verify-studio.cjs
```

Test real Firebase sign-in, D1 roles, appointment concurrency, private R2 downloads and notification provider delivery in a staging Cloudflare project before enabling patient use.
