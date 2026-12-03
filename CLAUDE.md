# SmartBoo — notes for Claude

Read this file and `docs/PRODUCT.md` before every task. If a task conflicts with them, ask first.

## Product

SmartBoo is an iOS app for US pet owners: everything about your pets in one place. The assistant **Boo** takes vet papers (photo, PDF), events and questions by voice or text, files everything into each pet's folder, sets reminders, and makes records quick to share (PDF via the iOS share sheet).

- Tab bar: a floating capsule **Today · Papers · Pets** + **Boo** to its right (Papers took Schedule's place on Nov 30; Schedule opens from Today). Boo opens as a bottom sheet, not a chat.
- First-version screens: Welcome, Today, Papers, Schedule (from Today), Boo (bottom sheet), Pet folder (+ pet list), Share.
- Main screen: **Today** (first tab, Figma "Today · V17"): Boo card, Next up, Coming up, Your pack, Done today.
- Main flow: talk-first. Welcome invites you to tell Boo about your pet (type, talk, or snap a vet paper in the same field); a paper → Boo creates the pet and its vaccines → review card "Looks right" → reminder.
- Boo's rules: never makes things up; simple records are saved right away with Undo, important ones (documents, meds, symptoms, plans, a new pet) go through a review card; never guesses which pet; no diagnoses or doses.
- Until the demo (Wed Dec 2): no household sharing, no accounts, no backend. Data lives on the phone behind a single storage module. The only server piece is one function for Boo.
- Components to start with: TabBar (with the Boo button), TaskRow, PetAvatar, BooSheet (bottom sheet), Card and Button.
- Bundle ID: `com.hannagekker.smartboo`. UI copy and sample data are in English.
- Full details: `docs/PRODUCT.md`.

## Stack

- Vite + React + TypeScript + Tailwind, mobile-first. Tailwind takes its values from our tokens, not from its default palette (no `bg-red-500` and the like).
- App: Capacitor 8 → iOS (TestFlight); web version on Cloudflare Pages. Android is not a focus.
- Boo's server function: Cloudflare Pages Functions (`functions/api/boo`); the AI key is a Cloudflare secret.
- Data on the phone, always through `src/data/store`. The store keeps one JSON file (`smartboo/data.json`) in the app's Data directory via `@capacitor/filesystem`; in the browser the same plugin uses IndexedDB.
- iOS plugins via Swift Package Manager only, never CocoaPods.
- Storybook for components.
- Architecture details: `docs/ARCHITECTURE.md`.

## Commands

Run them in the project folder. The first time, run `npm install`.

- `npm install` — downloads the libraries the app needs into `node_modules/`. Run again after `package.json` changes.
- `npm run dev` — starts the app on your computer at http://localhost:5173. Changes show up right away; stop it with Ctrl+C. In the Claude app it starts from the Browser panel ("app" in `.claude/launch.json`).
- `npm run build` — checks the TypeScript code for errors, then makes the finished app in `dist/`. This is what goes to the iPhone (Capacitor) and to Cloudflare Pages.
- `npm run preview` — opens the finished app from `dist/` to check the build before shipping.
- `npm run lint` — looks for common mistakes in the code (oxlint).
- `npm run ios` — builds the app and copies it into the iOS project (`ios/`, Capacitor). Then open it in the iPhone simulator from Xcode or the Claude simulator panel.
- `npm run assets` — makes the app icon and the launch screen (splash) for iOS from `assets/` (icon-only.png, plus the light and dark splash drawn from the tokens by `scripts/make-splash.cjs`). Run it after changing the icon or the canvas colours, then `npm run ios`.
- `npm run storybook` — opens Storybook at http://localhost:6006: every component on its own, in every state, with a Light/Dark switch and phone sizes. In the Claude app it starts from the Browser panel ("storybook" in `.claude/launch.json`).
- `npm run build-storybook` — makes the finished Storybook in `storybook-static/`, for publishing.
- `npm run site` — starts the marketing site (smartboo.app, the `site/` folder) on your computer at http://localhost:4321. In the Claude app it starts from the Browser panel ("site" in `.claude/launch.json`).
- `npm run build:site` — makes the finished marketing site in `site/dist/`. This is what goes to Cloudflare Pages for smartboo.app.

When I write «відкрий Storybook» / «открой Storybook» / «open Storybook»: start it ("storybook" in `.claude/launch.json`) and open it for me in the Browser panel.

When I write «онови iOS» / «update iOS»: run `npm run ios`, build the Xcode project `ios/App/App.xcodeproj` (scheme App) and launch it in the iPhone 17 Pro simulator, then show me a screenshot.

Testing data: the first launch shows Welcome; "Try with sample pets" there loads the sample pets (Rocky, Milo, Cleo, Tank). Settings → "Start fresh" goes back to the first launch; "Load sample pets" loads them again. Boo is real: `src/lib/booClient.ts` calls the server function `/api/boo` (Claude). With `npm run dev`, also run `npm run functions` in a second terminal (it serves `/api/boo` on port 8788; the key comes from `.dev.vars`). `VITE_BOO=fake npm run dev` uses the stand-in Boo in `src/lib/boo.ts`; "Try a sample one" in Snap always reads the sample paper without the AI. Test Boo's rules with `node scripts/boo-eval.mjs` (see `evals/boo`).

## Design

- Mockups and Variables live in Figma (file "Smartboo - Pet care app": screen Today · V17, page Design system).
- Tokens come from the Figma Variables collections "SmartBoo · Primitives" (raw colors), "SmartBoo · Color" (roles, Light and Dark, pointing to primitives) and "SmartBoo · Layout" (spacing, radii, sizes, fonts). The "Legacy · …" collections are an archive — ignore them.
- How tokens get into code: Figma → `design/figma-variables.json` (raw export, as is) → `npm run tokens` → `tokens.json` (W3C DTCG) → `src/styles/tokens.css` (Style Dictionary). CSS names are the Figma names: `accent/primary` → `--accent-primary`.
- To update tokens: change them in Figma, re-run the export, replace `design/figma-variables.json`, run `npm run tokens`. Never edit `tokens.json` or `tokens.css` by hand, and never rename tokens that come from Figma.
- Components use the semantic tokens (`--surface-*`, `--text-*`, `--accent-*`…), not primitives like `--blue-700`. Text and icons on an `accent/primary` fill use `text/on-accent`.
- Surfaces, back to front: `surface/canvas` (the screen) → `surface/panel` (cards and sections, with a 1px `border/card` hairline inside) → `surface/card` (controls and sheets: buttons, fields, checkboxes, the segmented thumb, bottom sheets, the tab bar capsule). Cards carry the soft card shadow (`glass/shadow` + a `glass/highlight` line inside). A background blur is used on the glass header icon buttons (back, settings) only, not on cards or the tab bar (costly in the iOS web view).
- Screen background: plain `surface/canvas` in both themes, pinned to the screen (dark is a flat `lavender/940`, no gradient or glows). No top scroll fade.
- Honey = attention: overdue Next up, the Attention card and the Attention key fact sit on `status/waiting-bg` (honey). The overdue dot and text stay rose (`status/waiting-dot`, `status/waiting-text`).
- Icon chips: coloured 40px chips (`icon/category-chip-*`, `icon/status-chip-*`) are for meaning icons only (health, vaccines, a status). Action icons stay neutral.
- Tailwind utilities carry the Figma names (mapped in `src/styles/base.css`): `bg-surface-card`, `text-text-primary`, `p-16`, `size-control-44`, `rounded-24`, `text-caption` … `text-display` (the SB/* text styles), `font-regular` / `font-medium`. Tailwind's own palette and scales are switched off. A value Figma has no token for (a size, the room for the tab bar) is written as an exact arbitrary value, e.g. `size-[48px]`.
- Colors, spacing, radii and fonts only through CSS variables. No hex values in components.
- Text contrast at least 4.5:1 (3:1 for large text and icons), in both themes.
- No made-up copy: UI texts come from `docs/PRODUCT.md` or the Figma mockups. If a text is missing, ask me.
- `design/` holds early HTML sketches — don't touch them. The one exception: `design/figma-variables.json`, the raw Variables export from Figma, is replaced with each new export.
- Mobile UI rules: works from 360px wide, checked at 390px; safe areas via `viewport-fit=cover` and `env(safe-area-inset-*)`; touch targets at least 44px; no hover-only states; no text selection or tap highlight on buttons; the page never scrolls sideways (swipeable rows like chips and Your Pack are fine); light and dark themes follow the phone.

## Components

- Screens are built only from `src/components/`. Inventory and decisions: `docs/COMPONENTS.md`.
- A new component goes into `docs/COMPONENTS.md` first, and I approve it before it is built.
- Variants and states come from Figma and are set by props (`variant`, `size`, `disabled`, `loading`, `error`…). Texts and data come in through props too: a component never knows which screen it is on.
- Every state a phone has: pressed (no hover), visible focus, disabled, loading (a second tap does nothing), field error (outline and a message under the field, not only color).
- Focus outline (for keyboard and Switch Control): only on tappable things, following their shape (`rounded-*`), drawn inside a row that sits in a card (`focus-inset`). In stories, set focus on one element (`focusVisible: ['button']`), never `true`. `npm run lint` checks this (`scripts/check-focus.mjs`).
- Touch targets at least 44×44, even when the shape is smaller. A real `button` for anything tappable, a label for every field, `aria-label` on icon-only buttons.
- In classes only tokens: no hex and no values in square brackets for colors, spacing, radii or fonts.
- Check page: `/components` (only in `npm run dev`) shows every component in every state, light and dark side by side.

## Marketing site (`site/`)

The landing page for smartboo.app is not the app, so it is free in form (decided Dec 3).

- It keeps the brand: Boo, the logo, the colours and the font from the tokens, the warm tone.
- Wherever it shows the product, it shows the real app UI (the app's own components or real screenshots), and it says only true things about Boo.
- Its layout, scale, type sizes, motion and its own blocks and illustrations are its own. The app rules "only tokens for sizes and spacing", "no values in square brackets" and "a new component goes into `docs/COMPONENTS.md` first" do not apply inside `site/`. Colours still come from the tokens, in light and dark.
- Copy about the product still comes from `docs/PRODUCT.md` or is approved by me first.
- The mobile UI rules still apply (from 360px wide, 44px touch targets, no sideways scroll, contrast), and so does "less motion".

## Working with me

- I'm a designer and this is my first app. Explain in plain words, one step at a time.
- Chat with me in Russian. Code, files, docs and commits are in English (the repo is a public portfolio).
- Plan first, then wait for my "ok".
- After each step, tell me what to check and where (which screen, which file).
- Don't change `README.md`, `docs/` or `design/` unless the task is about them.

## Git

- Commits follow Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`), in English, only after my "ok".
- `main` is the stable version. Each change gets its own branch and a pull request into `main`.
- Never push or merge without my "ok".
- No passwords, API keys or access tokens in the repo. The AI key lives only as a Cloudflare secret; `.env` files are ignored. Real vet documents for testing Boo stay in `boo-tests/` (ignored) and never get committed.
