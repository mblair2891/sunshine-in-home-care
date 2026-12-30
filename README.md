# Sunshine In Home Care

Multi-page website for Sunshine In Home Care LLC, a family-owned non-medical home care agency started in 2017 by Ranna Krawczyk. The site is built to help families in Grants Pass and Medford call or request a free in-home consultation.

## View it locally

From this folder:

```bash
python3 -m http.server 8080
```

Then open [http://127.0.0.1:8080/](http://127.0.0.1:8080/).

Use a local server rather than double-clicking `index.html`. Links between pages use folder paths such as `services/personal-care/`.

## What's in the project

```
index.html              Homepage
about/                  Owner, values, training
meet-the-staff/         Staff photos and bios, with placeholders until pictures are ready
services/               Overview and seven service pages
how-we-work/            Free consultation, four steps
testimonials/           Published review lines and care situations
locations/              Grants Pass, Medford, and the service area
contact/                Phones, addresses, and the consultation form
faq/                    Cost, hours, payment, matching, scope
careers/                Caregiver application
privacy/                How form information is handled
css/styles.css
js/main.js              Menu, call sheet, form checks
images/                 Stand-in photographs
scripts/build_site.py   Regenerates the HTML
sitemap.xml
robots.txt
```

## Rebuild the HTML

Page copy and shared header, footer, and schema live in `scripts/build_site.py`.

```bash
python3 scripts/build_site.py
```

The script checks that every page has one H1, a title, a meta description, valid JSON-LD, and working internal links.

Editable facts (offices, hours, homepage text, service introductions, and reviews) live in `content/site.json`. The generator reads that file. The editor below is the normal way to change it.

## Edit the site without touching code

The public pages stay the same HTML design. A signed-in editor at `/admin` updates the business facts, and the next page view uses the new text. This needs Node.js and Python 3.

```bash
cp .env.example .env
```

Set `AUTH_SECRET` to a long random string (`openssl rand -base64 32`). Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 10 characters). The editor stores its data in a local Cloudflare D1 database, not a `DATABASE_URL` file. Create the tables, then seed the first admin:

```bash
npm install
npx wrangler d1 migrations apply sunshine-db --local
npm run seed
npm run dev
```

`npm run dev` uses Turbopack. The Cloudflare Prisma client ships a Wasm query compiler, and the default Next.js webpack build does not load that file.

Open [http://127.0.0.1:3000/admin](http://127.0.0.1:3000/admin). The public site is [http://127.0.0.1:3000/](http://127.0.0.1:3000/).

| Role | What they can change |
| --- | --- |
| Admin | Site text, articles, stories, assistant answers, applications, features, email recipients, integrations, and who can sign in |
| Manager | Site text, articles, stories, assistant answers, application status, and which features are visible. Not users, email recipients, or integrations |
| Staff | Phone numbers, street address, city, ZIP, hours, and emergency contact. Can read applications but not change their status |
| Viewer | Read only. Cannot open applications |

The seed content uses the Medford office at 107 E Main St #23, Medford, OR 97501, phone (541) 500-1197.

### Add a user and assign a role

Sign in as an admin and open **Users**. Enter the person's name, email, a temporary password of at least 10 characters, and a role, then choose **Add user**. They sign in at `/admin/login` and can change nothing beyond that role. To change a role or set a new password, edit that person and choose **Save**. **Remove** takes away their access. The site always keeps one admin, and you cannot remove the account you are signed in with.

For a local trial, set `SEED_DEMO_USERS=true`. That creates `manager@sunshineinhomecarellc.com`, `staff@sunshineinhomecarellc.com`, and `viewer@sunshineinhomecarellc.com` using `DEMO_PASSWORD` (or the admin password if demo password is unset). Set `SEED_DEMO_USERS=false` on a public server so those accounts are not created.

If the admin password is lost, set `ADMIN_PASSWORD` to a new value, set `SEED_RESET_ADMIN=true`, sign in once, then set `SEED_RESET_ADMIN=false` again.

### Choose which features are visible

An admin or manager opens **Features**. Each switch shows or hides a part of the public site: the consultation form, the Locations menu, reviews, how it works, the cost section, articles, careers (including the application), benefits, caregiver stories, the referral form, and the invitation bands. Saving republishes the pages.

The website assistant switch is admin-only. Managers can still edit its answers. Adding a town is under **Edit content**: choose **Add a service area**, fill in the real street, phone, and fax, then save. Staff cannot add or remove an office.

### Where applications are emailed

An admin opens **Settings** and lists the inboxes under **Job applications**, one address per line. Consultation requests and chats that ask for a person use the consultation list. Caregiver referrals use the referral list. Up to eight addresses each.

Applications, consultations, referrals, and chat handoffs are also stored in **Applications**. Admin and manager can filter applications and set the status to new, reviewed, interviewed, hired, or rejected. Staff can read them. Viewer cannot open that page.

Email is sent only when `SMTP_HOST` is set in the server environment. Until then, the record is still saved and the screen says email is off. A resume is stored in the database, can be downloaded from **Applications**, and is attached to that email. It is not posted to a webhook.

### Teach the website assistant

The assistant answers from approved questions and the current office facts. If it is not sure, it offers the office phone and a short form so a person can call back. Visitors' messages are never saved or sent to an outside AI service, because people may mention their health.

Open **Assistant**.

- **Answers** shows waiting items first. Edit the wording, then choose **Approve**. **Hold for review** takes an approved answer out of use. **Remove** deletes it. **Add an answer** publishes one immediately.
- **Settings** (admin) turns the assistant on or off, edits the greeting, and sets the handoff email and phone. The default phone is (541) 500-1197.

### Connect other tools

Set these in `.env` or, where noted, in **Settings**. Environment values override the same setting saved in the admin.

| Need | What to set |
| --- | --- |
| Email | `SMTP_HOST`, `SMTP_PORT` (587), `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Any new lead | Settings → General webhook, an `https://` address |
| Hiring system | Settings → Hiring system webhook. Event `application.created` |
| Email marketing | Settings → Email marketing webhook. Events `consultation.created` and `referral.created` |
| Scheduling | Settings → Scheduling link. A `calendly.com` or `cal.com` URL. It appears on the contact page |
| Analytics | Settings → Google Analytics id, such as `G-XXXX` |

A webhook receives JSON like this. The resume file is not included.

```json
{
  "event": "application.created",
  "id": "application-id",
  "name": "A caregiver",
  "email": "person@example.com",
  "phone": "(541) 555-0102",
  "city": "Medford",
  "availability": "Weekday mornings",
  "resumeOnFile": true
}
```

Consultation and referral events include the same contact fields plus the form details. Point the URL at your CRM, marketing tool, or hiring system. Those tools differ, so the site sends a plain JSON POST rather than a private integration for each one.

### Connect the care software

The home care software can receive every care request, chat callback, application (with the resume), and caregiver referral. In it, turn on the **Website** module, then choose **Settings > Website > Make a key**. Apply `migrations/0003_deliveries.sql` here, then set both secrets:

```bash
npx wrangler secret put CARE_SOFTWARE_URL
npx wrangler secret put CARE_SOFTWARE_KEY
```

Nothing is sent until both are set, and forms sent earlier are not copied over. Each form is saved here first, so a visitor never waits on the care software. If it can't be reached, a schedule in `worker.js` checks every ten minutes and tries again, waiting longer after each failure, up to six hours. **Applications** says when forms are waiting. Use real requests only once the care software runs on hosting with a signed HIPAA agreement.

### Run it on Cloudflare

The admin, chatbot, applications, and roles use Cloudflare D1. The binding name is `DB` in `wrangler.toml`. Production does not read `DATABASE_URL`.

Create the database once and paste the printed `database_id` into `wrangler.toml`:

```bash
npx wrangler d1 create sunshine-db
```

The checked-in id is the `sunshine-db` database. Skip this step if you use it. Local `--local` commands use the database name. Remote commands need the real id.

Schema changes are SQL files in `migrations/`. Prisma does not push the schema to D1. Generate SQL from `prisma/schema.prisma`, then apply it with Wrangler:

```bash
npx prisma migrate diff \
  --from-empty \
  --to-schema prisma/schema.prisma \
  --script \
  --output migrations/0001_init.sql

npx wrangler d1 migrations apply sunshine-db --local
npx wrangler d1 migrations apply sunshine-db --remote
```

`--from-empty` is only for a database that has no tables yet. For a later change, copy the current schema, edit `prisma/schema.prisma`, and diff the copy:

```bash
npx prisma migrate diff \
  --from-schema prisma/schema.previous.prisma \
  --to-schema prisma/schema.prisma \
  --script \
  --output migrations/0002_change_name.sql
```

Apply that file with the same `wrangler d1 migrations apply` commands. `npm run db:sql` regenerates `migrations/0001_init.sql` from an empty database. Do not run it again after the first migration has been applied.

Set secrets before the first request that should create an admin. `SEED_DEMO_USERS` must be `false` on the public Worker.

```bash
npx wrangler secret put AUTH_SECRET
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD
```

`npm run preview` builds the Worker and opens it locally. `npm run deploy` builds and deploys it. On Cloudflare Pages or Workers Builds, set the build command to `npm run build` (or `npm run pages:build`) and the deploy command to `npx wrangler deploy`. The build command runs OpenNext, which writes `.open-next`. The deploy command needs that folder.

Saving in the admin updates D1 immediately. The public HTML is still built by `scripts/build_site.py` on a machine with Python. That step does not run inside the Worker, so a save asks Cloudflare for a new build. During that build `scripts/pull-content.mjs` reads the saved text from the live site and rebuilds the pages. The change is public in about three minutes. To turn this on, create a deploy hook for `main` under **Settings > Builds > Deploy Hooks** in the Worker, and save its address as the secret `DEPLOY_HOOK_URL`. The live address is set in that script, or in the build variable `PUBLISHED_SITE_URL`. Text saved in the admin replaces `content/site.json`, so change it in the admin and not in the file. `npm run preview` and `npm run deploy` copy the built HTML, CSS, and images into the Worker assets after the OpenNext build. On your own computer, `npm run dev` still rebuilds a page from D1 when Python is available.

Do not commit `.env`. The local D1 state lives in `.wrangler/` and is not committed. `prisma.config.ts` points the Prisma CLI at `data/prisma-cli.db` only so `prisma migrate diff` can run. The Worker does not open that file.

## Before this replaces the live site

- **Photographs.** The pictures in `images/` are warm stand-in scenes, not photos of Sunshine clients or staff. Replace them with real photos you have permission to use. Keep the same file names or update the paths in `scripts/build_site.py`.
- **Staff page.** Names, roles, bios, and photo paths live in the `STAFF` list in `scripts/build_site.py`. Leave `photo` as `""` to keep the placeholder frame. A path such as `images/staff/ranna.jpg` replaces that frame. A person with an empty `name` is left off the page. Add a person only when you have permission to publish their name and picture, then rebuild.
- **Form delivery.** Consultation requests, referrals, and job applications are saved in the admin and emailed when SMTP is configured. See “Where applications are emailed” above. The default inbox is `sunshine.inhomecare07@outlook.com`. The old site also linked `sunshine.inhomecare07@gmail.com`. Confirm which inbox should receive new messages.
- **License line.** The site says the agency is licensed, bonded, and insured, as requested. Add the license number next to that line when you want it public.
- **Office hours.** Weekday hours are shown as 9:00 a.m. to 5:00 p.m. Confirm the Friday close time before launch.
- **Analytics and Search Console.** Add a Google tag id in **Settings** when you want analytics. Canonical URLs and the sitemap use `https://www.sunshineinhomecarellc.com`. Submit `sitemap.xml` in Google Search Console after the new site is on that domain.
- **Pricing.** The FAQ cites the Oregon market median of about $40 an hour from the 2025 CareScout Cost of Care Survey and tells families Sunshine quotes its own rate after the home visit. Do not publish a rate here until the office wants a number on the site.

## Offices

| Office | Address | Phone |
| --- | --- | --- |
| Grants Pass | 777 NE 7th St Suite 103, Grants Pass, OR 97526 | (541) 659-0862 |
| Medford | 107 E Main St #23, Medford, OR 97501 | (541) 500-1197 |

Care is non-medical private duty support. It does not replace a physician, skilled home health, or hospice.
