# Tavan

Website of Udruženje Tavan, a psychosocial research, education and support association
from Sarajevo. Built with React (JSX), Tailwind CSS, Express and SQLite.

> **Status:** in development. Work is tracked in the GitHub issues; each feature lands
> through its own branch and pull request.

## Requirements

- Node.js 24 or newer (uses the built-in `node:sqlite` module, no native build step)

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

On first start, an empty database gets the starting content automatically.

The starting content comes from Tavan's organisation profile. The three texts are
examples, and news dates and volunteer entries are placeholders.

## Project layout

```
server/   Express API, SQLite schema and server-only logic
shared/   Code used by both browser and server (questionnaire scoring, errors)
src/      React app
tests/    Vitest tests
docs/     Design notes and client reference material
```

## Working on this repository

- Branches follow GitHub Flow: `main` always passes tests and lint; work happens on
  `feature/<name>` or `fix/<name>` branches merged through pull requests.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):
  `feat(booking): …`, `fix(api): …`, `docs: …`, `test: …`, `chore: …`.
- Copy `.env.example` to `.env` for local settings. Never commit `.env`.
