# SmartBoo

**Just hand it to Boo.**

SmartBoo is an iOS app for US pet owners that keeps everything about your pets in one place. Hand Boo, the built-in assistant, a paper from the vet or tell it what happened. Boo files it in the right pet's folder, remembers what's due and when, and pulls up the record you need in seconds — ready to share as a PDF.

**Try it:** [smartboo-pet-care.pages.dev](https://smartboo-pet-care.pages.dev) — the web version with sample pets, best at phone width. Boo is real: it runs on Claude. On iPhone: TestFlight (invite only).

Building in the [UX Hero](https://uxhero.design) Design Engineer cohort.

## Why

Pet records are scattered across clinic emails, PDFs, paper and memory. Vaccine and recheck dates slip, and when a boarding place or a new vet asks for the shots, owners can't pull them together quickly. Most owners don't want to log every day — so SmartBoo works from the papers they already get.

## What's in the first version

- **Snap a vet paper** — Boo reads it, creates the pet and its vaccines, and shows a review card before saving anything.
- **Reminders** — "Remind you 2 weeks before each one?" One tap.
- **Today and Schedule** — what's due for every pet, with simple checkboxes.
- **Pet folders** — papers, vaccines, meds and notes for each pet, any species.
- **Share** — a clean PDF of the record via the iOS share sheet.
- **Care sheet for a pet sitter** — the pet's routine, meds on their days, good to know and who to call; with your dates away, a box for each day.
- **Talk to Boo** — by voice or text. Boo never makes things up, never guesses which pet, and doesn't give diagnoses or doses.

Data stays on the phone: no accounts, no sign-in.

## Tech stack

- Vite + React + TypeScript + Tailwind CSS, design tokens from Figma Variables
- Capacitor → iOS (TestFlight); web version on Cloudflare Pages
- Boo runs on Claude (Anthropic API) in one Cloudflare Pages Function; the key is a Cloudflare secret, never in the app
- Storybook for components

## Components

Every component in every state, light and dark, at iPhone size: **[Storybook](https://main--6af74f44d16cc9fc689d9bef.chromatic.com)**.

It is published to Chromatic on every push to `main`. Locally: `npm run storybook` (http://localhost:6006).

## Run it locally

```bash
npm install
npm run dev
```

Opens at http://localhost:5173; "Try with sample pets" fills it with a sample household. For the real Boo, run `npm run functions` in a second terminal (it needs your own key in `.dev.vars`); without it, `VITE_BOO=fake npm run dev` uses a stand-in Boo.

## Status

First version shown at the cohort demo on December 2, 2026. Now in TestFlight and still growing.

## License

© 2026 Hanna Gekker. All rights reserved. The code is here to read, not to reuse.
