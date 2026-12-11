# Sunshine In Home Care

Multi-page website for Sunshine In Home Care LLC, a family-owned non-medical home care agency started in 2017 by Ranna Krawczyk. The site is built to help families in Grants Pass, Medford, and Brookings call or request a free in-home consultation.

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
services/               Overview and seven service pages
how-we-work/            Free consultation, four steps
testimonials/           Published review lines and care situations
locations/              Grants Pass, Medford, Brookings, and the service area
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

## Before this replaces the live site

- **Photographs.** The pictures in `images/` are warm stand-in scenes, not photos of Sunshine clients or staff. Replace them with real photos you have permission to use, especially a photo of Ranna and the team on the About page. Keep the same file names or update the paths in `scripts/build_site.py`.
- **Form delivery.** The consultation and careers forms validate in the browser. Until an inbox is connected, a valid form opens the visitor's email app addressed to `sunshine.inhomecare07@outlook.com`. To send submissions to a service such as Formspree, set `FORM_ENDPOINT` at the top of `js/main.js`. The old site also linked `sunshine.inhomecare07@gmail.com`. Confirm which inbox should receive new messages.
- **Brookings office.** Grants Pass and Medford are the primary offices. The Brookings office at 16399 Lower Harbor Rd, (541) 254-9099, is included because it is published on [sunshineinhomecarellc.com](https://www.sunshineinhomecarellc.com/). Remove that location in `scripts/build_site.py` if it should not be on the new site, then rebuild.
- **License line.** The site says the agency is licensed, bonded, and insured, as requested. Add the license number next to that line when you want it public.
- **Office hours.** Weekday hours are shown as 9:00 a.m. to 5:00 p.m. Confirm the Friday close time before launch.
- **Analytics and Search Console.** No analytics tag is installed. Add your tag before the closing `</head>` in `shell()` inside `scripts/build_site.py`, then rebuild. Canonical URLs and the sitemap use `https://www.sunshineinhomecarellc.com`. Submit `sitemap.xml` in Google Search Console after the new site is on that domain.
- **Pricing.** The FAQ cites the Oregon market median of about $40 an hour from the 2025 CareScout Cost of Care Survey and tells families Sunshine quotes its own rate after the home visit. Do not publish a rate here until the office wants a number on the site.

## Offices

| Office | Address | Phone |
| --- | --- | --- |
| Grants Pass | 777 NE 7th St Suite 103, Grants Pass, OR 97526 | (541) 659-0862 |
| Medford | 3539 Heathrow Way Suite 102, Medford, OR 97504 | (541) 500-1197 |
| Brookings | 16399 Lower Harbor Rd, Brookings, OR 97415 | (541) 254-9099 |

Care is non-medical private duty support. It does not replace a physician, skilled home health, or hospice.
