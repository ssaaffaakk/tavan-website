<div align="center">

<img src="public/favicon.svg" alt="" width="72">

# Tavan

**Website of Udruženje Tavan, a psychosocial research, education and support association
from Sarajevo.**

Members' writing, projects, meetings with a coordinator, optional wellbeing questionnaires,
donations and a newsletter, in Bosnian and English, with a light and a dark theme.

[![CI](https://github.com/ssaaffaakk/tavan-website/actions/workflows/ci.yml/badge.svg)](https://github.com/ssaaffaakk/tavan-website/actions/workflows/ci.yml)
![Node 24](https://img.shields.io/badge/node-24-5fa04e)
![React 19](https://img.shields.io/badge/react-19-61dafb)

[Highlights](#highlights) · [Quick start](#quick-start) · [Architecture](#architecture) ·
[Configuration](#configuration) · [Data and privacy](#data-and-privacy) · [Tests and CI](#tests-and-ci)

</div>

![Home page in the light theme](docs/screenshots/home-light.jpg)

## Highlights

<table>
<tr>
<td width="50%" valign="top">

**An editorial home page.** Inspired by [Novi Plamen](https://www.noviplamen.net):
a mosaic of featured posts, members' texts, short news, ongoing projects and the
newsletter, in black, white and dark brown.

**Two languages, two themes.** The public site and the emails to visitors exist in Bosnian
and English.
The dark theme follows the system setting until the visitor picks one, without a flash on
load.

**Members' writing.** Poetry, prose and essays get a calm reading layout.

</td>
<td width="50%" valign="top">

![Home page in the dark theme](docs/screenshots/home-dark.jpg)

![A member's poem](docs/screenshots/article.jpg)

</td>
</tr>
<tr>
<td valign="top">

![Choosing a day and an hour on a phone](docs/screenshots/meet-phone.jpg)

</td>
<td valign="top">

**Book a meeting with a coordinator.** One hour, weekdays 9:00 to 17:00, Sarajevo time.
Free hours only, never who booked. The slot is held for two hours until the visitor
confirms it through the emailed link, and both sides get an email.

**Built against abuse.** At most two bookings per visitor a day and a daily cap for
the whole site. When the cap is reached, the coordinators are told by email.

</td>
</tr>
<tr>
<td valign="top">

**Optional questionnaires.** GAD-7 (anxiety), PHQ-9 (mood) and WEMWBS (wellbeing),
one question at a time, with plain-language feedback.

**The visitor decides.** Answers never leave the browser unless the visitor shares
them with the coordinators of their meeting. Even then the server stores only the scores,
never the answers. Discarding them takes one click.

</td>
<td valign="top">

![A questionnaire on a phone](docs/screenshots/check-in-phone.jpg)

</td>
</tr>
<tr>
<td valign="top">

![Choosing a donation amount](docs/screenshots/donate.jpg)

</td>
<td valign="top">

**Donations in KM.** 10, 20 or 50 KM or any amount from 5 to 5000 KM, paid through
Stripe Checkout (test mode). The site never sees card details.

**Newsletter with double opt-in.** The visitor confirms by email, and every newsletter
has an unsubscribe link, plus a one-click unsubscribe header that mail programs show
as their own button. The signup form gives the same answer for new and existing
addresses, so it can't be used to check who is subscribed.

**A small admin page for Tavan.** Write texts, news and projects in both languages,
send a post to subscribers, and see upcoming meetings and shared results. Form errors
name the field and the rule in the page's language.

</td>
</tr>
</table>

<p align="center">
<img src="docs/screenshots/home-phone.jpg" alt="Home page on a phone" width="300">
</p>

## Quick start

Requirements: Node.js 24 or newer (the site uses the built-in `node:sqlite` module, so
there is no native build step).

```bash
npm install
cp .env.example .env     # then edit .env, see "Configuration"
npm run dev              # http://localhost:5173
```

On first start the database `data/tavan.db` is created and filled with starting content
from Tavan's organisation profile. Without any further setup the site works fully on a
laptop: emails are written to `outbox/` instead of being sent, and card donations are
switched off until a Stripe test key is set.

## What the site does

| Page | What visitors can do |
|---|---|
| `/` | Read the newest texts by members, short news and ongoing projects; sign up for the newsletter |
| `/about`, `/work`, `/partners`, `/team`, `/visit` | Learn about Tavan (text from the organisation profile); `/visit` shows the address on a map with a link to Google Maps |
| `/projects` | Ongoing and completed projects |
| `/texts`, `/news` | Members' texts (prose, poetry, essays) and news |
| `/meet` | Book one one-hour meeting with a coordinator, weekdays 9:00 to 17:00 (Sarajevo time); the booking is held for two hours until confirmed through the emailed link |
| `/check-in` | Optional questionnaires (GAD-7, PHQ-9, WEMWBS) with short feedback. Answers stay in the browser; the visitor can share the scores with the coordinators of their meeting, or discard them |
| `/donate` | Donate 10, 20, 50 KM or another amount from 5 to 5000 KM by card (Stripe Checkout) |
| `/admin` | For Tavan: write texts, news and projects in both languages, send a post to newsletter subscribers, see upcoming meetings and shared questionnaire results |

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
| `TRUST_PROXY` | Running behind a reverse proxy | See "Running behind a proxy". Leave empty on a laptop |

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

Every API error has the same shape: `{ "error": { "category", "code", "message",
"retryable" } }`, with category `validation`, `permission`, `business` or `transient`.

## Still needed from Tavan

These are marked as placeholders on the site (tracked in issue #12):

- Bank details for donations by transfer, and what donations are used for
- Photos for texts, news, projects and support groups, or Tavan's approval of the demo images in
  `public/images/demo/`: two photos from Općina Centar's report on Tavan's Mad Balkans
  workshop (March 2025), seven members' artworks from Tavan's catalogue „Naši identiteti“
  (2024), five photos from Tavan's Facebook page and four images from its Instagram, all
  without participants' faces. They
  are there for showing the site to Tavan; `server/seed-data.js` names the source of each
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
