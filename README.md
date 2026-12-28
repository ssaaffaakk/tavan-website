<div align="center">

<img src="public/favicon.svg" alt="" width="72">

# Tavan

**The website of Udruženje Tavan, a psychosocial research, education and support
association in Sarajevo.**

Read members' poems and stories, follow Tavan's projects, book a first meeting with a
coordinator, try optional wellbeing questionnaires, donate, and get the newsletter.
In Bosnian and English, light or dark.

[![CI](https://github.com/ssaaffaakk/tavan-website/actions/workflows/ci.yml/badge.svg)](https://github.com/ssaaffaakk/tavan-website/actions/workflows/ci.yml)
![Node 24](https://img.shields.io/badge/node-24-5fa04e)
![React 19](https://img.shields.io/badge/react-19-61dafb)
![SQLite](https://img.shields.io/badge/database-SQLite-0f80cc)

[Try it](#try-it-in-two-minutes) · [Tour](#a-quick-tour) · [The brief](#how-the-brief-is-covered) ·
[Architecture](#architecture) · [Configuration](#configuration) · [Privacy](#data-and-privacy) ·
[Tests](#tests-and-ci)

</div>

![The home page: featured posts as a mosaic of photos and artworks](docs/screenshots/home-light.jpg)

## In one minute

Tavan brings together people with lived experience of psychosocial difficulties and
professionals. Its weekly groups (self-help, family members, literature, calligraphy,
tai chi) are free for every member. The site has three jobs, taken from the project brief:

| | The site lets people… |
|---|---|
| **Communicate** | learn who Tavan is, what it does and how to join |
| **Express** | read prose, poetry and essays by members, in a calm, minimalist layout |
| **Organise** | book a one-hour meeting with a coordinator, and decide what to share before it |

The look follows [Novi Plamen](https://www.noviplamen.net), the reference the client chose:
black, white and dark brown, from Tavan's logo, with a home page that mixes large photo
tiles, image cards, short news and a big newsletter band.

## Try it in two minutes

You need [Node.js 24](https://nodejs.org) or newer. The database is Node's built-in
`node:sqlite`, so there is nothing to compile.

```bash
npm install
npm run dev              # open http://localhost:5173
```

That is all. On first start the site creates `data/tavan.db` and fills it with content
from Tavan's organisation profile and demo photos. It runs fully on a laptop:

- **Emails** are saved as files in `outbox/` instead of being sent, so you can book a
  meeting and open the confirmation email there.
- **Card donations** stay off until you add a Stripe *test* key (see [Configuration](#configuration)).
- **The admin page** (`/admin`) turns on when you set an `ADMIN_PASSWORD` of 12 or more
  characters in `.env`: `cp .env.example .env`, then edit it.

## A quick tour

<table>
<tr>
<td width="50%" valign="top">

**Reading.** Featured posts, members' texts, short news and projects, each shown in its
own way so the home page never feels like a plain list.

![Members' texts and short news in the dark theme](docs/screenshots/home-dark.jpg)

</td>
<td width="50%" valign="top">

**One article.** Title and excerpt on the left, the picture on the right, then the text,
and a quiet reminder about donations at the end.

![A member's poem](docs/screenshots/article.jpg)

</td>
</tr>
<tr>
<td valign="top">

**Groups.** Every support group with its picture, whether it is open, and what it does.

![The support groups, each with a picture](docs/screenshots/work-groups.jpg)

</td>
<td valign="top">

**Donations in KM.** 10, 20 or 50 KM or any amount from 5 to 5000 KM, paid on Stripe's
own page. The site never sees card details.

![Choosing a donation amount](docs/screenshots/donate.jpg)

</td>
</tr>
</table>

<table>
<tr>
<td width="33%" valign="top">

![The home page on a phone](docs/screenshots/home-phone.jpg)

**On a phone,** the mosaic becomes one column and the menu folds away.

</td>
<td width="33%" valign="top">

![Choosing a day and an hour on a phone](docs/screenshots/meet-phone.jpg)

**Booking:** pick a coordinator, a weekday and a free hour between 9:00 and 17:00.

</td>
<td width="33%" valign="top">

![A questionnaire on a phone](docs/screenshots/check-in-phone.jpg)

**Questionnaires,** one question at a time, with short feedback at the end.

</td>
</tr>
</table>

### A visitor's journey

1. **Reads** about Tavan, its groups and its members' writing, in Bosnian or English.
2. **Books** a one-hour meeting on `/meet`. The hour is held for them, and they get an
   email with a confirmation link.
3. **Confirms** with that link. Holds end after two hours, or when the meeting starts if
   that is sooner, so an unconfirmed hour goes back to the calendar by itself. The
   coordinators then get an email with the visitor's details and the groups they ticked.
4. **Optionally** fills in a questionnaire on `/check-in`. The answers stay in the browser.
5. **Decides:** share the scores with the coordinators before the meeting, or discard
   them. Shared scores reach the coordinators with the meeting time only, never the
   visitor's name or email.

## How the brief is covered

| The brief asks for | Where it is |
|---|---|
| Information about Tavan, from its profile | `/about`, `/work`, `/partners`, `/team`, `/visit` (map and directions); text in [`src/content/profile.js`](src/content/profile.js) |
| Minimal design in black, white and dark brown | Colour tokens in [`src/index.css`](src/index.css), light and dark theme |
| Members' prose, poetry and other texts | `/texts`, with three short example texts in [`server/seed-data.js`](server/seed-data.js) |
| Ongoing and completed projects | `/projects` and one page per project |
| An optional newsletter | Signup on the home page, confirmed by email; the admin sends a post to all subscribers |
| A scheduler for one one-hour meeting, working days 9:00–17:00 | `/meet`; slots in [`server/lib/slots.js`](server/lib/slots.js), booking rules in [`server/routes/bookings.js`](server/routes/bookings.js) |
| Optional anxiety, depression and wellbeing questionnaires with short feedback | `/check-in`; scoring in [`shared/questionnaires.js`](shared/questionnaires.js). GAD-7 and PHQ-9 replace the Beck inventories (BAI, BDI-II), which are licensed by Pearson; WEMWBS as asked |
| Share the results with the coordinators, or discard them, without revealing who it is | Share or discard on `/check-in`; the email shows the meeting time and scores only ([`server/routes/reports.js`](server/routes/reports.js)) |
| Donations, in the style of Novi Plamen | `/donate`, a letter-style page with suggested amounts (Stripe Checkout, test mode) |
| Bosnian and English, light and dark | Switches in the top bar; every string in [`src/i18n/dictionary.js`](src/i18n/dictionary.js) |
| An informative home page that already shows texts and projects | `/` |
| Smooth animations | Fade-ins as sections scroll into view ([`src/components/Reveal.jsx`](src/components/Reveal.jsx)); off when the system asks for reduced motion |
| React, Tailwind CSS, JSX and SQLite, runnable on a laptop | See [Try it](#try-it-in-two-minutes) and [Architecture](#architecture) |

## Pages

| Page | What visitors can do |
|---|---|
| `/` | Read the newest texts by members, short news and ongoing projects; sign up for the newsletter |
| `/about`, `/work`, `/partners`, `/team`, `/visit` | Learn about Tavan; `/visit` shows the address on a map with a link to Google Maps |
| `/projects` | Ongoing and completed projects |
| `/texts`, `/news` | Members' texts (prose, poetry, essays) and news |
| `/meet` | Book one one-hour meeting with a coordinator, weekdays 9:00 to 17:00 (Sarajevo time), confirmed through the emailed link |
| `/check-in` | Optional questionnaires (GAD-7, PHQ-9, WEMWBS) with short feedback; share the scores with the coordinators of your meeting, or discard them |
| `/donate` | Donate 10, 20, 50 KM or another amount from 5 to 5000 KM by card (Stripe Checkout) |
| `/admin` | For Tavan: write texts, news and projects in both languages, send a post to subscribers, see upcoming meetings and shared questionnaire results |

## Built to be safe

- **Fair booking.** At most two bookings per visitor a day and a daily cap for the whole
  site; when the cap is reached, the coordinators get an email. The calendar shows free
  hours only, never who booked.
- **No hidden tracking of answers.** Questionnaire answers never leave the browser unless
  the visitor shares them, and then the server keeps only the scores.
- **Safety first.** Any answer above zero on PHQ-9 question 9 (thoughts of self-harm)
  shows a support message with emergency numbers and Tavan's contacts, and flags the
  coordinators' email.
- **Private by default.** The newsletter form gives the same answer for new and existing
  addresses, so nobody can check who is subscribed. Every newsletter has an unsubscribe
  link and a one-click unsubscribe header.
- **Hardened server.** Security headers on every response, limits on request size and on
  repeated attempts, an `HttpOnly`, `SameSite=Strict` admin cookie, and every SQL value
  passed as a parameter.

## Architecture

One Node.js process serves the React app and the JSON API on a single port. In
development, Vite runs inside Express as middleware; in production, Express serves the
built files from `dist/`.

```mermaid
flowchart LR
  B["Browser<br/>React 19 + Tailwind 4"] -->|"JSON over /api"| A["Express 5 API"]
  A --> D[("SQLite<br/>node:sqlite")]
  A -->|"SMTP, or .eml files in outbox/"| M["Email"]
  A -->|"Checkout sessions"| S["Stripe"]
  S -.->|"donor returns to /donate/thanks"| B
```

| Layer | Tools |
|---|---|
| Frontend | React 19, React Router 7, Tailwind CSS 4, Vite 8 |
| Backend | Node.js 24, Express 5, built-in `node:sqlite` |
| Email | Nodemailer 11 (falls back to files in `outbox/`) |
| Payments | Stripe Checkout through the official `stripe` package (test mode) |
| Quality | Vitest 5 and Supertest, ESLint, GitHub Actions |

Questionnaire scoring lives in `shared/` and runs in both the browser (instant feedback)
and the server (it recalculates shared scores instead of trusting the browser).

Every API error has the same shape: `{ "error": { "category", "code", "message",
"retryable" } }`, with category `validation`, `permission`, `business` or `transient`.

## Configuration

Settings live in `.env` (copy `.env.example`; every value there is a placeholder).
`.env` is in `.gitignore`. Never commit it.

| Variable | Needed for | Notes |
|---|---|---|
| `PORT` | – | Default `5173` |
| `PUBLIC_URL` | Links in emails, Stripe return pages | The address visitors use, e.g. `https://tavan.example` |
| `DATABASE_PATH` | – | Default `data/tavan.db` |
| `ADMIN_PASSWORD` | `/admin` | At least 12 characters. Unset, shorter or still the example value: the admin page stays off |
| `COORDINATOR_EMAIL` | Booking and questionnaire emails to Tavan | |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Sending real email | Empty `SMTP_HOST`: emails go to `outbox/`. TLS is required except on port 465, which uses implicit TLS |
| `STRIPE_SECRET_KEY` | Card donations | Only a test key (`sk_test_…`) is accepted; anything else switches card donations off |
| `STRIPE_WEBHOOK_SECRET` | Recording donations whose donor never returns | Optional. The signing secret (`whsec_…`) of the webhook pointing at `PUBLIC_URL/api/donations/webhook` |
| `TRUST_PROXY` | Running behind a reverse proxy | See [Running behind a proxy](#running-behind-a-proxy). Leave empty on a laptop |

When something is missing, the server says so at start-up, for example
`STRIPE_SECRET_KEY is not set: card donations are off.`

### Emails in development

Without `SMTP_HOST`, every email (booking confirmations, coordinator notices, newsletter
confirmations, newsletter posts) is saved as an `.eml` file in `outbox/`. Open one with
any mail program, or read the text in an editor; the body is quoted-printable. The site
shows a note when an email went to the outbox instead of being sent.

### Card donations in Stripe test mode

1. Create a Stripe account and copy the **test** secret key (it starts with `sk_test_`).
2. Put it in `.env` as `STRIPE_SECRET_KEY` and restart `npm run dev`.
3. Donate on `/donate` and pay with one of the test cards listed in
   [Stripe's testing docs](https://docs.stripe.com/testing).

Stripe sends the donor back to `/donate/thanks`; the server then asks Stripe whether the
session is paid and only then records the donation as paid.

A donor may close the tab before coming back. To record those donations too, add a webhook
in the Stripe dashboard (Developers → Webhooks) pointing at
`PUBLIC_URL/api/donations/webhook`, with the events `checkout.session.completed` and
`checkout.session.async_payment_succeeded`, and put its signing secret in `.env` as
`STRIPE_WEBHOOK_SECRET`. The server checks Stripe's signature on every event and refuses
anything unsigned. Stripe can only reach a public address, so on a laptop the webhook
stays off and the return page does the job.

## Data and privacy

`data/tavan.db` holds personal data: names and email addresses of people who booked a
meeting, newsletter subscribers, and **shared questionnaire scores, which are health
data**. Shared scores are stored with the meeting time only, without the visitor's name or
email, but the meeting links them to a booking. `outbox/` contains the same kind of data
as emails.

- Both folders are in `.gitignore`. Never commit them or send them around.
- A meeting and its shared scores are deleted 30 days after the meeting date, when the
  server starts and then once a day (`server/lib/retention.js`). Donations are kept.
  `outbox/` is not cleaned up: delete old files there yourself.
- The booking limits store the visitor's IP address (an IPv6 address only up to its /64
  network) in the `rate_events` table, so a restart does not reset them. Rows are
  deleted once they are older than 24 hours.
- Two outside services see visitors' IP addresses: every page loads its fonts from Google
  Fonts (`index.html`), and the map on "How to find us" is embedded from OpenStreetMap.
- Keep backups of the database encrypted and access to the server limited to Tavan.
- Questionnaire answers stay in the visitor's browser unless the visitor chooses to share
  them. Then the server recalculates the scores from the answers and stores only the
  totals, bands and the PHQ-9 item 9 flag, never the individual answers.

## Running behind a proxy

`npm start` serves the built site and the API on every network interface (`npm run dev`
only on `127.0.0.1`). If a reverse proxy (nginx, Caddy, a hosting platform) sits in front:

- Set `TRUST_PROXY` to the proxy's address or subnet, e.g. `10.0.0.1` or `loopback`.
  Without it, every visitor looks like the proxy and shares one set of limits, so one
  visitor's wrong admin passwords would lock out everyone.
- Never use `true` or a number of proxies: Express would then believe an
  `X-Forwarded-For` header from anyone who reaches the port directly. The server refuses
  both.
- Make the app's port reachable only through the proxy.
- Use `https` in `PUBLIC_URL`; the admin cookie is then marked `Secure`.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start the site and API at http://localhost:5173 (Vite runs inside Express, one port) |
| `npm run build` | Build the React app into `dist/` |
| `npm start` | Serve `dist/` and the API in production mode (run `npm run build` first) |
| `npm test` | Run the unit and API tests (Vitest) |
| `npm run lint` | Lint all JavaScript and JSX (ESLint) |
| `npm run seed` | Fill an empty database (`DATABASE_PATH`, default `data/tavan.db`) with starting content; a database that already has content is left alone |

## Tests and CI

285 tests in 22 files (`npm test`), run on every pull request and every push to `main`
together with lint and a production build ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

| Area | Tests | What they check |
|---|---:|---|
| Admin | 65 | Sign-in, sessions, content editing, notifications, what meetings and reports reveal, translated error messages |
| Bookings and slots | 57 | Weekday 9–17 slots, holds and confirmation, limits, emails |
| Questionnaires and reports | 41 | Scoring and bands for all three, sharing only to a real meeting |
| Donations | 25 | Amounts, Stripe errors, paid and unpaid sessions, signed webhook events, limits |
| Newsletter | 19 | Double opt-in, expiry, unsubscribe and one-click unsubscribe, same answer for every address |
| Content, profile and database | 36 | Bilingual content API, seeding, starting images, profile links, schema and its migrations |
| App, frontend, errors, mail | 22 | Body limits, private files never served, security headers, error shape, outbox |
| Formatting, translations, pages | 20 | Dates in both languages, matching dictionary keys, page heading, map and its links, footer links, group pictures |

Stripe and email are replaced with small fakes in tests, so the suite needs no network
and no keys.

## Project layout

```
server/          Express app, SQLite schema, start-up
server/routes/   API: content, bookings, reports, donations, newsletter, admin
server/lib/      Meeting slots and rate limits
shared/          Code used by browser and server (questionnaire scoring, dates, errors)
src/             React app: pages, components, translations (src/i18n/dictionary.js)
tests/           Vitest tests
docs/            Design notes, client reference material, README screenshots
```

## Still needed from Tavan

These are marked as placeholders on the site (tracked in issue #12):

- Bank details for donations by transfer, and what donations are used for
- Photos for texts, news, projects and support groups, or Tavan's approval of the demo images in
  `public/images/demo/`: two photos from Općina Centar's report on Tavan's Mad Balkans
  workshop (March 2025), seven members' artworks from Tavan's catalogue „Naši identiteti“
  (2024), five photos from Tavan's Facebook page and four images from its Instagram, all
  without participants' faces. They are there for showing the site to Tavan;
  `server/seed-data.js` names the source of each
- Confirmation of the emergency numbers on the questionnaire page (124 ambulance, 122
  police, 123 fire) and of any support line Tavan wants to list
- Validated Bosnian translations of GAD-7, PHQ-9 and WEMWBS, and registration for WEMWBS
  use, before the questionnaires go live
- Review of the English translation of the profile text

## Working on this repository

- Branches follow GitHub Flow: `main` always passes tests and lint; work happens on
  `feature/<name>`, `fix/<name>` or `docs/<name>` branches merged through pull requests
  after CI passes.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):
  `feat(booking): …`, `fix(api): …`, `docs: …`, `test: …`, `chore: …`.
- Copy `.env.example` to `.env` for local settings. Never commit `.env`.
