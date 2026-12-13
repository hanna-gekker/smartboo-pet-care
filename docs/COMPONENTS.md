# SmartBoo · Components

Inventory of what repeats across the screens, as of Nov 12, 2026. It compares the Figma page "Design system" (sections Core components and Patterns) with the code in `src/components/` and `src/screens/`. Names follow Figma.

States used below:
- **pressed**: the look under the finger. Phones have no hover.
- **focus**: a visible outline for the keyboard and VoiceOver.
- **disabled**: can't be tapped, and the text stays readable.
- **loading**: a spinner, and a second tap does nothing.
- **error**: an outline plus a message under the field, not only a color.

Touch targets are at least 44×44 pt, even when the shape is smaller.

## 1. Base components (session 3, P8)

| Component (Figma) | Screens | Variants | States | Props in plain words | In code now |
|---|---|---|---|---|---|
| **Button** | Welcome, Today, Boo sheet, Pet folder, Add your pet, Edit profile, Share | Primary, Secondary, Ghost · size Medium, Large | pressed, focus, disabled, loading | label; variant; size; icon (optional); full width; disabled; loading; what happens on tap | `Button` in `ui.tsx` has four variants: primary, secondary, ghost and **dark**. Dark isn't in Figma. It has one size, 48 px. There is no loading state and no pressed look from Figma, only a generic shrink. |
| **Icon button** | Today, Schedule, Boo sheet, Pets, Pet folder, Share, Add your pet, Settings | Primary, Secondary, Soft · size 40, 56 | pressed, focus, disabled | icon; label for VoiceOver; style; size | `IconButton` in `ui.tsx` comes in one style only. The mic and camera on Today, Send in the Boo sheet and the vet's phone circle are drawn by hand. |
| **Card** | Today, Schedule, Pets, Pet folder, Settings, Share, Boo sheet | Plain, Tappable | pressed (when tappable), focus | content; padding (normal or none, for lists); what happens on tap | `Card` in `ui.tsx`. Figma has no standalone Card component: cards exist only inside Next up card, Attention card and Key fact tile. |
| **Form field** (TextField) | Add your pet, Edit profile, Boo review card, Your profile | Text, Date, Choice (select) | focus, disabled, **needs check** (Figma), **error** | label; value; type; placeholder; hint under the field; error message; needs check; trailing icon | `Field` and `inputClass` in `ui.tsx`. It has a "needs check" state but no error state, and no `aria-invalid` or `aria-describedby`. The search field in Pet folder is drawn by hand. |
| **Tab bar** + **Tab item** | Today, Schedule, Pets, Pet folder, Settings, Boo sheet | Active tab: Today, Schedule or Pets | pressed, focus, active (`aria-current`) | active tab (read from the address); what the Boo button does | `TabBar.tsx`. Frosted glass capsule; the active tab is a pill in the `nav/active-*` tokens with the filled icon (see section 14). |

## 2. SmartBoo's own components (session 3, P9 candidates)

| Component (Figma) | Screens | Variants | States | Props in plain words | In code now |
|---|---|---|---|---|---|
| **Task row** (with **Checkbox** and **Status pill**) | Today, Schedule, Boo sheet, Share · Pick pets | Default, Done, Waiting (overdue) | pressed (checkbox), focus | title; detail (dose); pet; time or date line; state; what happens on tick | `TaskRow.tsx`. It works out "overdue" and builds the time text itself; that logic should come in as props. Status pill doesn't exist in code yet. |
| **Pet avatar** | Today (Your pack), Pets, Pet folder, Boo sheet, Share | Color: lavender, mint, pink, butter, ocean, slate or none · Status: Normal, Waiting · size S, M, L | — (decoration) | pet (photo or first letter); color; size; due-soon dot; name under it | `PetAvatar` in `ui.tsx`. It always uses the accent color (no pet colors) and takes any size in px (28–112). |
| **List row** / **Summary row** | Pets, Pet folder, Settings, Share · Pick a set, Boo answer, Vaccines | Leading: icon, photo or none · Trailing: chevron or action ("Call") | pressed, focus | title; subtitle; value; leading icon or photo; trailing chevron or action | No component yet. It's drawn by hand five times, each differently: the pet card on Pets, the Profile rows and the vet card in Pet folder, the vet rows in Settings, and the set cards in Share. |
| **Section header** | Today, Schedule, Pet folder, Settings, Boo sheet | With or without an action link | pressed, focus (link) | title; action text and what it does | `SectionTitle` and `TextLink` in `ui.tsx`. Schedule draws its own uppercase heading. |
| **Ask Boo input** | Today, Boo sheet | Idle, Typing | pressed, focus, disabled (Send) | placeholder; text; what happens on send, mic and camera | No component yet. The Boo card on Today and the text field in the Boo sheet are drawn separately. |
| **Next up card** | Today | With or without a second action (Book vet) | pressed (buttons) | task; pet; main action; second action | No component yet. It's put together by hand on Today: a Card, a Task row and two buttons. "Book vet" is a link styled like a button by hand. |
| **Key fact tile** / **Attention card** | Pet folder, Today (gap hint) | Tone: Default, Attention | — (pressed, if tappable) | icon; label; value; extra line | `Tile` lives inside `PetFolder.tsx`. The gap hint on Today ("I don't know … shots yet") is drawn by hand. |
| **Filter chip** | Pet folder (History) | Selected, Default | pressed, focus, selected | label; selected; what happens on tap | `Chip` in `ui.tsx`. The suggestion chips in the Boo sheet and the "Which pet?" chips are drawn by hand. |
| **Timeline item** | Pet folder | By record type (icon) | — | icon; title; date; detail; source document | `HistoryItem` lives inside `PetFolder.tsx`. |
| **Nav bar** / **Screen title** | Nav bar: every inner screen · Screen title: Pets, Today, Schedule | Nav bar with or without a right action | pressed, focus (back, action) | title; right action | `StackScreen` in `ui.tsx` covers the nav bar. Large titles on Today, Schedule and Pets are drawn by hand three times. |
| **Boo / Character** | Welcome, Today, Boo sheet, tab bar | Idle, Listening | — (animation) | state; size | `BooFace` in `TabBar.tsx` is one static drawing. |
| **Bottom sheet** (Figma: **Sheet header**) | Boo sheet | — | open, being dragged | title; content; what happens on close | `BottomSheet.tsx`. |
| **Segmented control** | Schedule (Week / Month) | Week, Month | pressed, focus, selected | options; selected | Not in code. Schedule has a week view only. |
| **Pet hero** | Pet folder, Edit profile | Pet colors | — | pet; color | Drawn by hand in `PetFolder.tsx`. |
| **Colour swatch** | Edit profile | Colour, None · Default, Selected | pressed, focus, selected | color; selected | Not in code. The pet color can't be picked yet. |
| **Toast** ("Saved · Undo") | Every screen, after Boo saves something | With or without Undo | pressed (Undo) | text; Undo action | `Toast.tsx`. **Not in Figma.** |

These are in Figma but not used on any screen or in code: Progress ring, Stat tile, Timeline step, and Chip (Core components; it differs from Filter chip).

## 3. Built by hand in several places, each differently (first to fix)

1. **Rows with a leading icon or photo and a trailing chevron or action.** Pets list, Pet folder (vet card, Profile), Settings (vets), Share (sets, Pick pets). These become List row / Summary row.
2. **Round icon buttons.** They come in three sizes (44, 48, 40 px) drawn by hand: Today (mic, camera), Boo sheet (Send), Pet folder (vet phone). These become Icon button.
3. **Checkbox circle.** It's drawn twice, differently: in Task row (28 px circle, `border-control` ring) and in Share · Pick pets (`surface-subtle` ring). These become Checkbox.
4. **Buttons made from links or plain `button`s.** "Book vet" on Today, the two test buttons in Settings, "Snap it / Not now" on Today, "Explore with sample pets" on Welcome. These become Button (and a Ghost size).
5. **Text fields.** `Field` (forms), the search in Pet folder, the Boo text field, the Ask Boo pill on Today. These become Form field and Ask Boo input.
6. **Large screen titles.** Today, Schedule and Pets each repeat the same `h1` classes. This becomes Screen title.
7. **Pill-shaped choices.** `Chip` (Pet folder), Boo suggestions, "Which pet?" and the answer chips in the Boo sheet. These become Filter chip and Chip.

## 4. Decisions (Nov 12, 2026)

1. **Button "dark".** Dropped. Next up uses Primary ("Done") and Secondary ("Book vet"), as in Figma.
2. **Error state for Form field.** Added in Figma: a `status/error-border` outline plus an icon and a message in `status/error-text` under the field.
3. **Card.** Added in Figma: Plain (padding 16), List (no padding, `border/control` outline), Tappable (pressed: `surface/subtle`). No shadow.
4. **Toast.** Added in Figma: a `surface/nav` capsule, 56 high, with a check, the text and a Ghost "Undo" button.
5. **Sizes.** Button Medium is 44 (`size/control-44`) and Large is 56. Checkbox is 32 (`size/control-32`). Pet avatars use the new `size/avatar-40/48/72/80/128`. The room under the tab bar has no token yet.

## 5. Built (session 3, P8)

Base components in `src/components/`, each state set by props. They are shown on the dev-only page `/components` in light and dark.

| Component | File | Props |
|---|---|---|
| Button | `Button.tsx` | `variant` (primary, secondary, ghost) · `size` (medium, large) · `icon` · `full` · `disabled` · `loading` · `onClick` (if it returns a promise, the button loads by itself and ignores more taps) |
| Icon button | `IconButton.tsx` | `icon` · `label` (for VoiceOver, required) · `variant` (primary, secondary, soft) · `size` (40, 56; 40 sits in a 44 tap area) · `disabled` |
| Card | `Card.tsx` | `variant` (plain, list) · `onClick` (makes it Tappable) |
| Form field | `TextField.tsx` | `label` · `hint` · `error` · `needsCheck` · `trailingIcon` · `options` (turns it into a choice list) · plus the usual input props |
| Tab bar | `TabBar.tsx` | `active` (today, schedule, pets or none) · `overdue` (dot on Schedule) · `onBoo` · `docked` |

## 6. Built (session 3, P9)

SmartBoo's own components, also on `/components`.

| Component | File | Props |
|---|---|---|
| Boo (Figma Boo / Character) | `BooCharacter.tsx` | `state` (idle: slow breathing; listening: faster pulse) · `look` (full: with glow, halo and shadow; mini: the flower alone, as in the tab bar) · `size` · `animated`. Colors are `ai/*` tokens; motion stops when the phone asks for less |
| Checkbox | `Checkbox.tsx` | `checked` · `label` (read by VoiceOver) · `onChange` · `tone` (default, waiting) · 32 circle in a 44 tap area |
| Task row | `TaskRow.tsx` | `title` · `detail` · `meta` (the grey line) · `state` (default, done, waiting, skipped — grey, not checked, the line says "Skipped"; Nov 29, 2026) · `pet` · `onToggle` · `onOpen` (Today, Schedule: only the circle, a 44 × 44 target, checks the task; the rest of the row opens it in the Record sheet — decided Nov 29, 2026) · `flush` (no side padding, inside Next up) |

- **Task row "waiting"** (decided Nov 12, 2026): a third state not drawn in Figma yet. An overdue task's line and circle take `status/waiting-text`, so it stands out in Coming up.
- What the line says and whether a task is overdue is worked out in `src/lib/tasks.ts` (`taskState`, `taskMeta`), not inside the row.
- The tab bar's Boo button now shows the mini Boo from Figma. Other screens still show the old ghost (`BooFace`) until P10.

## 7. Screens on components (session 3, P10)

Every screen is built from `src/components/`; the old Button, IconButton, Card, Field and the ghost `BooFace` are gone.

| Component | File | Props |
|---|---|---|
| List row (Figma List row + Summary row) | `ListRow.tsx` | `title` · `subtitle` · `label` (small text above, like Summary row) · `value` · `note` (one more grey line under the title and the value, across the whole width, so the value never squeezes it: a pet's last event, Nov 30, 2026) · leading `icon` / `pet` / `photo` (a round photo, the owner in Settings) / `emoji` · `trailing` (chevron or an action pill like "Call") · `href` or `onClick` (the whole row is the tap target). A pill with its own `href` on a row with `onClick` makes two tap targets: the row opens, the pill calls (the vets in Settings, Nov 29, 2026) |
| Pet avatar | `PetAvatar.tsx` | `pet` · `size` (sm 40, md 48, lg 72, xl 80, hero 128 — the size/avatar-* tokens) · `dueSoon` |

Still hand-built, for later: Key fact tile and Timeline item (Pet folder), Filter chip (`Chip` in `ui.tsx`), Ask Boo input (Today, Boo sheet), Status pill, Pet avatar petals, Nav bar and Screen title, the Boo sheet's big actions.
Values without a token left in classes: `pb-[144px]` (room for the tab bar), `max-w-[320px]`, `max-w-[420px]`, `max-w-[560px]`, `max-h-[88dvh]`, `h-[6px]` (sheet handle).

## 8. Today as in Figma (Nov 12, 2026)

Today follows the Figma screen "1 · Today": header with the logo, Next up, the Boo card, Coming up, Your pack, Done today, each a card 16 apart.

| Component | File | Props |
|---|---|---|
| Logo (Figma Logo · Horizontal) | `Logo.tsx` | — (colors are tokens: ai/petal-*, brand/logo-core, text/primary) |
| Status pill | `StatusPill.tsx` | `status` (waiting, upcoming, done) · `label` |
| Next up card | `NextUpCard.tsx` | `pet` · `title` · `meta` · `status` (pill) · `onDone` · `onBookVet` (only with a vet). Waiting sits on `status/waiting-bg` |
| Ask Boo input | `AskBooInput.tsx` | `placeholder` · `onType` · `onSnap` · `onTalk` |
| Pet avatar with petals | `PetAvatar.tsx` | `petals` (ocean, lavender, butter, mint, pink, slate) · `dueSoon`; plus `outlined` for the white ring on Next up |

Decisions (Nov 12, 2026):
- **No name in the greeting.** There are no accounts, so it's "Good morning" until the app asks for a name.
- **Share is gone from the Today header.** It stays in Pet folder.
- **The gap hint ("I don't know Milo's shots yet…") is gone from Today.** It isn't in Figma.
- **No "Add" in Your pack.** Pets are added from the Pets tab.
- **Pet colors are given by order** (`src/lib/petColors.ts`) until a color picker exists in the profile.
- **Next up texts:** the pill and the line come from `src/lib/tasks.ts` (`taskPill`, `nextUpMeta`).
- **Icons are the Figma set** (`Icon.tsx`, 31 icons from "Icon / …"), with the Figma names (`sun`, `calendar`, `paw`, `settings`, `chevron-left`…). The line stays 1.5px at any size. `search` and `more` aren't in Figma yet and are drawn in the same style.
- **Icon button "Plain"**: the icon alone, no circle — Settings on Today (Figma turns off the fill and stroke there).
- **Checkbox ring:** 1.5px, as in Figma (`ring-[1.5px]`; no stroke token).

Forced looks for the board and Storybook: `data-state="pressed"` or `data-state="focus"`.

The screens still use the older versions in `ui.tsx` (Button, IconButton, Card, Field). They move to these components in P10, and the old ones are deleted then.

## 9. Welcome as in Figma (Nov 12, 2026)

Welcome follows the Figma screen "Welcome" (and "Welcome · Dark"): Boo on top with "Tap Boo to talk", a glass Reminder card as an example, the title in the middle, two buttons and two notes at the bottom.

| Component | File | Props |
|---|---|---|
| Glass card (Figma "Glass card") | `GlassCard.tsx` | `pet` (photo, 40) · `title` · `caption`. Frosted glass: a see-through fill, blur behind it and an `ai/*` gradient edge. Glass is used here (the Reminder card) and on the tab bar |
| Tap hint (Figma "Tap hint") | `TapHint.tsx` | `label` · `onClick`. A small mic and a caption that opens Boo for voice |
| Note (Figma "Note") | `Note.tsx` | `icon` · `children`. A 16 icon and a grey caption, centred |

Decisions (Nov 12, 2026):
- **Welcome background** is the `.bg-welcome` class in `base.css`: the `ai/backdrop-*` gradient with an `ai/sheen` wash, plus soft `ai/aura-*` glows (dark only) and `ai/boo-backdrop` behind Boo (light only).
- **"No papers right now" is gone.** Tapping Boo or "Tap Boo to talk" opens Boo, as in the Figma prototype.
- **"Explore with sample pets" is gone for now.** It isn't in Figma. Sample pets stay in Settings → "Load sample pets" (reachable once there is a pet).
- **The Reminder card is an example**, always Rocky from the sample photos, not a real task.
- **Icon lines scale with the size** (Figma rule since Nov 12): 24 → 1.5, 20 → 1.25, 16 → 1. This replaces "the line stays 1.5px" in section 8.
- **Room for the tab bar** is now the Figma token `size/tab-bar-room` (128), and the max widths are `size/max-width-*`.

## 10. Pets as in Figma (Nov 13, 2026)

Pets follows the Figma screen "11 · Pets": "Your pack" with a caption and a + button, the pet list, then an "Add a pet" row. No new components.

Decisions (Nov 13, 2026):
- **List cards have no outline**, as in Figma: a white card, rows split by a 1px `surface/subtle` line.
- **The status on the right of a pet row** comes from `petStatus()` in `src/lib/tasks.ts`: "2 overdue" or the task name when overdue (red), "… today", the next task with its date, or "All good". Daily chores don't count.
- **Age in the list is short**: "7 y", "5 mo" (`ageShort()`).
- **A ListRow value takes at most 40% of the row**, so a long status never squeezes the pet's name.

## 11. Schedule as in Figma (Nov 13, 2026)

Schedule follows the Figma screen "5 · Schedule": the Today header (logo, settings) with the month over the title, the week strip in a card, then a card per section ("Today · 2 of 6 done", "Tomorrow · Thu, Nov 5 · 3 tasks", "Later this week · 2 tasks"). No new components.

Decisions (Nov 13, 2026):
- **Done tasks stay inside their day**, crossed out at the end of the list. There is no separate "Done today" section here.
- **Week strip dots:** coral when something on that day is overdue, violet when something is planned (`status/waiting-dot`, `status/due-dot`).
- **No week arrows** (not in Figma). Other weeks are reached through Month (section 12).
- **The empty state** ("Boo hint" in Figma) is not built yet; the old grey line stays until then.

## 12. Schedule · Month (Nov 13, 2026)

Figma "5b · Schedule · Month": a Week / Month switch under the title; Month shows the whole month in a card instead of the week strip. The cards below stay the same.

| Component | File | Props |
|---|---|---|
| Segmented control (Figma "Segmented control") | `SegmentedControl.tsx` | `options` ({ value, label }[]) · `value` · `onChange` · `label` (for VoiceOver). A grey capsule (`surface/subtle`), the chosen segment is a white capsule (`surface/card`) with a medium label. 44 high, each segment a real button (`role="radio"`) |
| Month calendar (Figma "Month") | `MonthCalendar.tsx` | `month` (any day in it) · `selected` · `today` · `dots` (day → overdue, due, done) · `onSelect` · `onPrev` · `onNext`. Month name with ‹ › arrows, weekday row, day cells 40×44 (tap area 44), the selected day a blue capsule, one dot under a day, legend "Overdue · Due · Done" |

Decisions (approved Nov 13, 2026):
- **The switch remembers nothing**: Schedule always opens on Week.
- **One dot per day**, the most urgent wins: overdue (coral) → due (violet) → done (green, `status/done-dot`, when everything on that day is done).
- **Past days** have grey numbers, as in Figma.
- **Tapping a day** in Month shows that day's card below, like in Week. ‹ › move by a month.

## 13. Boo sheet as in Figma (Nov 13, 2026)

The Boo sheet menu follows Figma "8 · Boo sheet", and typing follows "8a · Typing". No new components: the tiles and the header are parts of `BooSheet.tsx`.

Decisions (Nov 13, 2026):
- **"What's up?" without a name.** There are no accounts (same as the Today greeting).
- **Three tiles: Talk, Snap, Type.** Talk is highlighted. Type opens a step with the text field and Send; the field is gone from the menu.
- **No suggestion chips.** A grey "Try: …" line shows two examples instead.
- **All sheets have 24px side padding and a 5px handle in `border/control`**, as in Figma.
- The other Boo steps (consent, snap, reading, review, remind, photo, answers) keep their current look for now; they have their own Figma frames (6a–6g, 8b–8d, 9, 10).

## 14. Glass tab bar and surfaces (Nov 14, 2026)

The tab bar and the card surfaces follow the new Figma "Tab bar" + "Tab item" (Patterns). Tokens came in with a full Variables export.

| Component | File | What changed |
|---|---|---|
| Tab bar | `TabBar.tsx` | Frosted glass capsule (`surface/glass` at 85%, a soft top sheen, 24 background blur, 1px `border/glass-rim-*` rim inside), no shadow. 62 high with 4 inside, tabs 54 high, 21 from the screen edges (348 wide on a 390 phone). Selected tab: a `nav/active-fill` pill with a soft `nav/active-shadow`, the filled icon in `nav/active-icon`, the label in `nav/active-content`. Other tabs: outline icon and label in `text/secondary`. Icons 20, labels SB/Tab label (11/14 Medium, `text-tab-label`). Boo is the mini flower at 62, breathing, with no circle. No fade under the bar: content scrolls under the glass |
| Due dot | `TabBar.tsx` | `overdue`: an 8px `status/waiting-dot` on Schedule's icon (tab centre + 3, 8 from the top) with a 2px ring outside: `nav/dot-ring`, or `nav/dot-ring-active` on the selected tab. VoiceOver reads "Schedule, overdue" |
| Icon | `Icon.tsx` | `sun-fill`, `calendar-fill`, `paw-fill` (Figma Icon / …-fill) for the selected tab |
| Card, screen cards | `Card.tsx`, Today, Schedule, Month, Pet folder | On `surface/panel` with a 1px `border/card` hairline inside (a ring, so it takes no room). Next up and the Boo card keep their tint and get the hairline too. Rows inside cards have no hairline |
| Logo | `Logo.tsx` | Petals use `brand/logo-petal-*` (one step deeper in light); Boo keeps `ai/petal-*` |

Surfaces, back to front:
- `surface/canvas` — the screen (light: iOS grey #F2F2F7).
- `surface/panel` — cards and sections (white in light, `gray/900` in dark), with the `border/card` hairline.
- `surface/card` — controls and sheets: buttons, fields, checkboxes, the segmented thumb, bottom sheets.
- `surface/glass` — the tab bar.

Also from the export: overdue and form errors are rose (`status/waiting-*`, `status/error-*`).

## 15. New visual design (Nov 19, 2026)

Everything follows the current Figma "★ Screens" and the Design system page; tokens came in with a full Variables export (`npm run tokens`).

| Component | File | What changed |
|---|---|---|
| Screen background | `base.css` (`body::after`) | Light: plain `surface/canvas`. Dark: `surface/canvas-top → mid → bottom` with a `surface/haze` and three `surface/glow-*` radials in the top-right corner. Pinned to the screen, not to the page. The solid band under the clock is gone (a light blur instead); the fade behind the tab bar is gone |
| Card, section cards | `Card.tsx`, all screens | `surface/panel` + 1px `border/card` + `.shadow-card` (0 8 28 `glass/shadow`, a 1px `glass/highlight` inside). No background blur on cards. Rows inside have no fill and no dividers; the header has no strip of its own |
| Tab bar | `TabBar.tsx` | Frosted-glass capsule (Nov 20: Anna asked for the glass back; Figma draws it solid): see-through `surface/glass` over a 24 blur with more saturation, so what scrolls under it shows through, softened; `border/card` hairline, `glass/highlight` on top, soft shadow. Below and around it a bottom scroll edge (`.tab-bar-edge`, as in iOS 26): content fades into the screen background with a soft blur, so nothing shows sharp between the capsule and the bottom of the screen. Selected tab: a `nav/active-fill` pill (indigo in light) with `nav/active-icon` / `nav/active-content`, no shadow |
| Icon button | `IconButton.tsx` | Secondary = glass (`surface/panel`, `border/card`, 30 blur, card shadow): back and settings. Soft = `accent/primary-subtle` with an accent icon |
| Button | `Button.tsx` | Secondary = soft accent pill (`accent/primary-subtle`, `accent/on-subtle` label). New **Outline**: white with a 1px accent outline (Welcome "Add your pet") |
| Checkbox | `Checkbox.tsx` | 24 circle (was 32), check icon 14; the tap area stays 44 |
| Task row | `TaskRow.tsx` | Checkbox on the left, before the pet photo, gap 12. Done = checked + crossed out in `text/secondary`; the photo isn't faded |
| Ask Boo input | `AskBooInput.tsx` | `variant="row"` (Today): a white pill with the placeholder and the Soft camera, then a separate 56 Primary mic. `variant="field"` (Welcome): one pill on `surface/canvas` with a `border/card` hairline, camera (white, `border/card`) and mic (`accent/primary`) both 40 inside |
| Segmented control | `SegmentedControl.tsx` | White capsule (`surface/card`, `border/card`, card shadow); the chosen segment is a `nav/active-fill` pill with a medium `nav/active-content` label |
| Next up, Attention, Key fact tile | `NextUpCard.tsx`, Pet folder | Honey attention: `status/waiting-bg`; the Attention tile adds `status/attention-border` |
| Icon chips | `ListRow.tsx`, Pet folder history (`.chip-category`, `.chip-status` in `base.css`) | 40 circles with a diagonal `icon/category-chip-*` (or `icon/status-chip-*`) gradient and a white icon. Light: a 1px border inside. Dark: no ring (Nov 30) — the dark fill alone, a calm filled circle in the same family as the soft chips; the override lives in `base.css` until Figma's Dark `icon/category-chip-border` / `icon/status-chip-border` are made transparent. Only for meaning icons; actions stay neutral |
| Boo card (Today) | `Today.tsx` | `ai/card-*` gradient with a white wash from the top left, `border/ai-card` hairline |
| Filter chip | `ui.tsx` (`Chip`) | Selected = `accent/primary` with `text/on-accent`; default = white with a `border/control` outline |
| BooFlower (new) | `BooFlower.tsx` | Boo's "jelly flower" drawing (Figma "Boo · Jelly flower", face G8): eight glossy petals, a soft core, round eyes with two glints, a smile and blush. Used by BooCharacter and the Logo mark. Its colours are the Figma Variables `boo/*` (light and dark) |
| Boo / Character | `BooCharacter.tsx` | Idle: the petals sway ±8° and the eye glints look the same way (~6 s loop), a blink at a random moment every 3–5 s (sometimes twice). No breathing. Reduced motion: only the blink. Listening unchanged. Glow and halos from `ai/glow`, `ai/halo` |
| Logo | `Logo.tsx` | The mark is the jelly flower (still) |
| Welcome | `Welcome.tsx` | Talk-first: Boo on a calm glow with sparkles, a white card with the title, "Just hand it to Boo.", the Ask Boo field and "Add your pet" (Outline); the "isn't a vet" note at the bottom. The Reminder glass card, "Tap Boo to talk", "Snap a vet paper" and the "stays on this phone" note are gone |
| Today | `Today.tsx` | Coming up is a checklist: tasks done today stay in place, checked and crossed out. No "Done today" section |

Decisions (Nov 19, 2026):
- **Text on soft accent fills uses `accent/on-subtle`** (the Call pill, the selected day in Week and Month): `accent/primary` on `accent/primary-subtle` is 4.1:1, below 4.5.
- **Section titles stay SB/Title (24 Medium).** Figma frames show 21 Semibold, but there is no text style or Variable for it yet.
- **No 20px padding token**, so cards keep 24 where Figma has 20.
- `GlassCard` and `TapHint` are no longer used on screens; they stay in Storybook for now.
- Pet folder keeps its current layout with the new look. The Figma layout (Attention card, Health list, "Share records" under the name) is a separate step.

## 16. Pet photo placeholders and step-by-step Add your pet (built, Nov 19, 2026)

Figma: page "✏️ Drafts" → "Pet avatars · final" (557:135773, section "Pet placeholders") and page "★ Screens" → section "Add your pet · step by step" (A1–A6 dog, A3h/A5h/A6h hamster, A3f/A6f fish). Screen: `AddPet.tsx` at `/pets/new`; `PetForm.tsx` now only edits a profile.

| Component | Status | Variants and states | Props | Notes |
|---|---|---|---|---|
| **Pet avatar · placeholder** | **built** (`PetAvatar.tsx`, `PetPlaceholder.tsx`, drawings in `petAnimals.ts`); new size `tiny` (20) | 17 species (`other` = paw) · large (flower frame) and ≤24 (plain circle) · Pet hero with an "add photo" badge | `pet` (no photo → placeholder by `pet.species`), `size`, `petals`; hero: `onAddPhoto` | Large: the flower in the pet's frame colour; inner circle = the pet colour with a deeper shade and a soft white top light at 75%; the animal in `pet/animal` (white; off-white in dark) with eyes, nose and smile in `pet/animal-eye`, ≈117% of the circle, clipped. ≤24: plain circle with a 1.5px `surface/card` ring, white silhouette without a face. Hero badge: 32, `surface/card` + `border/card` + card shadow, camera 18, at 45° bottom right with its centre 0.45 × the avatar size from the avatar centre along the diagonal (Figma: 58 on a 128 flower), tap area ≥44. All frame colours of one species taken → a 22 initial badge (`surface/card`, `text/primary`, `border/card`). The drawing is decorative (`aria-hidden`); alone it reads "<Name>, no photo". The 17 drawings come from the Figma SVG export, as paths in `src/components/petAnimals.ts` |
| **Species tile** | **built**, `SpeciesTile.tsx` | default · selected · pressed · focus | `species`, `label`, `selected`, `onSelect` | `surface/card`, 1px `border/card`, radius 16, ~84 high: the placeholder flower 48 and the label (SB/Caption, `text/secondary`). Selected: `accent/primary-subtle` fill + 1px `accent/primary` edge, label `text/primary`. A radio in a radio group ("Species"), tap area ≥44 |
| **Step bar** | **built**, `StepBar.tsx` | — | `steps`, `current` | One segment per step, 4 high, round ends, gap 8 (Figma 6, no token); done and current = `accent/primary`, the rest `border/card`. VoiceOver reads "Step 2 of 5" |
| **Colour swatch** | **built**, `ColorSwatches.tsx` | default · selected · pressed · focus | `label`, `value`, `onChange` | The six `pet/*` colours as 32 circles in a radio group (44 tap area each); the chosen one has a 2px `accent/primary` ring with a gap. Figma's "no colour" swatch is left out: every pet has a frame colour |
| **Boo hint** | **built**, `BooHint.tsx` | with or without actions | `children` (the text), `actions` | A Card with the mini Boo (44), the question (SB/Body) and up to two buttons under it (Primary + Ghost) |

Also used: Nav bar (`StackScreen`, new props `onBack` for a step back inside a flow, `back={false}`, and `footer` for buttons pinned to the bottom), Form field (`TextField`), Filter chip (`Chip`, new `role="radio"` for one answer: breed, unit), Checkbox, Button, Pet avatar (the flower now takes any size: 48 in the Species tile, 128 on step 2 with the add-photo badge, 112 on the "all set" card).

Gaps in Figma: popular breed lists exist only for dogs, hamsters and fish. Other species get the breed field and "I'm not sure" until Figma has their lists. Links on the grey canvas ("Add a photo", "Skip", "Or just tell Boo") use `accent/on-subtle`: `accent/primary` on `surface/canvas` is 4.4:1.

Data (built): weight units are `lb` / `kg` / `g` / `oz` (`src/lib/weight.ts`). `Species` is the 17 species above (stored `reptile` → `lizard`, `small mammal` → `hamster`). Each pet stores its frame colour (`color`); older pets get the colour they already showed. A new pet gets its species' Figma colour if no pet of that species has it, else a free one (`pickPetColor`). Weight units: lb / kg for larger pets, g / oz for small mammals, birds and reptiles; fish have none.

Colours: the placeholder's deeper inner circle uses the role tokens `pet/<colour>-deep` (ocean, lavender, pink, mint, slate) and `pet/butter-deep → pet/butter-deep-end` (a gradient for butter); in dark all `pet/*` colours are muted (photo frame petals too, on purpose).

## 17. Unified Schedule (built, Nov 19, 2026)

Figma: ★ Screens → section "Schedule · unified" (S1 Week, S2 Month, S3 Past day, S4 Empty day, S5 Dark). Built with the audit values in §18.

| Component | Status | Variants and states | Props | Notes |
|---|---|---|---|---|
| **Day tile** | **built**, `DayTile.tsx` | default · today · selected · today + selected · pressed · focus · with 0, 1, 2 or more pets | `day`, `label`, `today`, `selected`, `pets`, `onSelect` | 46 × 58 (stretches to its column), radius 16. Default: `surface/card`, 1px `border/card` inside; the number on top (Caption Strong, `text/primary`) in a 22 slot. Today: the number in a 22 `accent/primary` circle, `text/on-accent`. Selected: `accent/primary-subtle` fill + 1px `accent/primary` edge. Under the number up to two 20 pet photos with a 2px ring in the tile's own fill; more than two → one photo + a 20 "+N" badge (`text/secondary` fill, Tab label in `surface/card`, N = pets − 1). A real button with an aria-label like "Wednesday, November 4, today, 3 tasks"; the tap area is the whole tile |
| **Calendar** | **built**, `Calendar.tsx` (replaces `MonthCalendar.tsx`) | week · month | `view`, `anchor`, `selected`, `today`, `petsByDay`, `countByDay`, `onSelect`, `onPrev`, `onNext` | The month title ("November" + the year in `text/tertiary`, SB/Title), the weekday row (the selected day's column in `text/primary`, Caption Strong) and Day tiles: one row in Week, a 7-column grid in Month. Days and rows are the same 6 apart (`space/6`, added to Figma for this, Nov 19), as in Figma; the 12 is only between the weekday row and the tiles. Tiles keep their tall 46 × 58 shape (aspect 46:58) and the grid fills the width like the cards: 46 × 58 on 390, about 42 × 53 on 360, 48 × 60 on 402 (iPhone 17 Pro), 52 × 65 on 430. ‹ › move by a week or a month: not in Figma, kept so another month can be reached. The old dots and legend are gone |

The day under the calendar is built from existing parts: the day's title (SB/Title), **To do** (Task rows, "{done} of {total} done"; overdue first, then open, then done; on a past day "Cleo · Tue 12 PM" in rose), **Happened** (List rows with the pet photo: "Cleo weighs 3.9 kg" · "9:20 AM · −0.3 kg since Nov 10", other records with their own title and detail; records now keep the time they were logged), and on an empty day a Boo hint with a title (`BooHint title="All good."`, "Next: {task} for {pet} {when}."). "Today", "Tomorrow" and "Later this week" sections are gone. Happened has no count (the Figma "2 of 5 done" there is a copy of To do's).

Settled by the audit (§18): no Semibold, radius 16, Month rows 12 apart. Not built: the small rose dot on Nov 1 in the Month mockup (its meaning isn't specified).

## 18. Design system audit (Nov 19, 2026)

| Component | File | What changes |
|---|---|---|
| Button · Secondary | `Button.tsx` | Adds a 1px `accent/primary` edge inside, in every size and state (still the soft `accent/primary-subtle` fill with an `accent/on-subtle` label) |
| Ask Boo input | `AskBooInput.tsx` | One layout, two surfaces (`surface` prop): `card` = a white `surface/card` field (on the Boo card, Today); `canvas` = a grey `surface/canvas` field (on a white card, Welcome). Both: a 1px `border/card` edge, 8 inside on the top, right and bottom; the placeholder takes the free width; the camera is a Soft 40 inside (`accent/primary-subtle`, accent icon, no edge); the mic is a Primary 56 outside on the right, gap 8, centred. Replaces `variant="row" \| "field"`. Figma's 20 on the left becomes 24 (no 20 token) |
| Welcome card | `Welcome.tsx` | Radius 24, padding 24 on every side |
| Boo colours | `BooFlower.tsx` | The jelly flower uses the Figma Variables `boo/*` (light and dark); the raw `--boo-*` values in `base.css` are gone. In dark the white glow around the face is hidden, as in the Figma dark variant |
| Day tile (§17) | `DayTile.tsx` | Radius 16 (not 12); Month rows 12 apart. No Semibold anywhere: today and the selected day are marked by their fill, not by weight. Labels use Caption Strong (Medium 13), "+N" uses the Tab label (Medium 11). Empty day: Body Strong / Body S. This settles the deviations listed in §17 |

## 19. States (Nov 19, 2026)

Figma: Design system → section "States" ("States · interactive components", "States · Dark"). No hover on phones.

| State | Rule | Where |
|---|---|---|
| Pressed | One step deeper fill. Primary → `accent/on-subtle` (in dark, where it equals `accent/primary`, a darker accent instead: `.pressable-primary` in `base.css`); Secondary and selected tiles → `accent/primary-soft`; Ghost, Outline, Secondary icon button, chips, segments, tabs, list and task rows, tappable cards, day and species tiles → `surface/subtle`. The small shrink (`.press`) stays | `Button`, `IconButton`, `Chip`, `SegmentedControl`, `TabBar`, `TaskRow`, `ListRow`, `Card`, `DayTile`, `SpeciesTile` |
| Focus | A 2px `accent/primary` ring with a 2px gap; inside the row (radius 24) for rows in a card (`focus-inset`); on the pill's own edge for tab bar items and Week / Month segments (`focus-inside`, with a thin `surface/card` line inside so it shows on a chosen pill too). Fields: their own 2px `accent/primary` border (TextField; the whole Ask Boo field) | everything tappable (§ rule in CLAUDE.md, `scripts/check-focus.mjs`) |
| Disabled | 40% opacity | all controls |
| Loading | An 18 spinner in the label colour instead of the label; the button keeps its width and ignores taps | `Button` |
| Error | The Form field Error variant (rose border, icon, message) | `TextField` |

Task row: the whole row is one checkbox now (a tap anywhere checks it; VoiceOver reads "Clean litter box, Cleo · 12:00 PM, checkbox"); the circle is only the picture.

Shown everywhere: every component in the list above has a story per state in Storybook (Pressed, Focus, Disabled, Loading, Error, Selected / Checked / Waiting / Today where they apply; `Button` and `IconButton` also have an **AllStates** table like the Figma board) and a row on `/components`, light and dark. For `/components`, components take an optional `data-state` ("pressed" / "focus") that only forces the look; screens never pass it. New `disabled` on `Chip`, `ColorSwatches`, `SpeciesTile` and `AskBooInput` (the whole input at 40%, inert).


## 20. Boo errors and first-launch sheets (Nov 19, 2026)

Figma: ★ Screens → "Boo" (8e Photo too blurry, 8f Couldn't read, 8g Camera access off, 8h Offline, 8i Didn't catch that) and the first-launch sheets 6a–6g. Copy: PRODUCT.md "When something goes wrong".

| Component | Status | Variants and states | Props | Notes |
|---|---|---|---|---|
| **Boo error** | new, `BooError.tsx` | paper (a small paper thumbnail) · voice ("…") · text (what was typed) | `input`, `message`, `primary`, `secondary` | On the right, what you gave Boo in a `surface/subtle` bubble (radius 16, padding 8; the paper thumb 44 × 56, radius 8, `surface/card` with `border/card` and grey lines). Under it the mini Boo (40) and Boo's words (SB/Body L). Two Large buttons side by side, Primary then Secondary. The second button is always a way without the AI |
| **Sheet header** | new, `SheetHeader` in `BooSheet.tsx` | idle · listening (Reading) | `title`, `listening` | Figma "Header": the mini Boo (56) and the title (SB/Title), 12 apart; content 16 below it |
| **Source row** | Card (tappable) | default · pressed · focus | — | Figma 6a "Sources": three cards (radius 16, `surface/card`, `border/card`, padding 16): a 40 `accent/primary-subtle` circle with the accent icon, the label (Body Strong), a chevron. Camera · Photo library · PDF from Files |
| **Reading** | in `BooSheet.tsx` | moving · still (reduced motion) | — | Figma 6c: a 112 × 140 paper (radius 8, grey lines, an accent title bar and circle) with an accent scan line moving down and up; under it a review-card skeleton (`surface/panel`, radius 24, grey bars) with a soft shimmer |

When each error shows up today (Boo is still faked): **Offline** when you pick a paper with no connection (the paper waits and is read as soon as you're back online); **Didn't catch that** when Talk hears nothing. **Photo too blurry**, **Couldn't read** and **Camera access off** come from the real Boo and the iPhone camera later; their place is ready (`readPaper` can fail with them) and they are in Storybook and on `/components`.

## 21. Plush Boo and the paw logo (Nov 25, 2026)

Figma: Design system → "Boo / Character" (15 states × Light / Dark), Logo page → "Logo" and "Logo / App icon".

| Component | File | What changes |
|---|---|---|
| **Boo / Character** | `BooCharacter.tsx`, images in `src/assets/boo/` | Boo is now a plush lavender paw with a face: a picture, not a drawing. Nine poses (the Figma states share these pictures): **idle** (Idle, Sway, Rest, Blink), **listening**, **wave**, **reading**, **writing**, **happy**, **oops**, **sleeping**, **bell**. Each pose has a dark version exported with Figma's dark image filters (exposure −0.15, contrast +0.15, highlights −0.2, saturation +0.1), so Boo doesn't glow on the dark screen. `look="full"` (176 × 192): the picture over a soft oval shadow (`ai/float-shadow`, 70%, blur 6), as in Figma; `look="mini"`: the picture alone (tab bar). Motion: idle = a slow gentle sway and float (about 6 s); listening = a soft pulse; reduced motion = still. No blink (there is no closed-eyes picture). `BooFlower.tsx` is removed |
| Where each pose goes (Figma ★ Screens) | screens | Welcome and the Boo card: **wave** · sheet headers, Boo sheet, tab bar: **idle** · Talk: **listening** · Reading…: **reading** · Remind you…: **bell** · Boo errors and "Notifications are off": **oops** · empty day: **sleeping** · "{Name} is all set": **happy** |
| **Boo hint** | `BooHint.tsx` | New `pose` prop (default **wave**) |
| **Logo** | `Logo.tsx` | The word "SmartBoo" alone (Figma "Logo", Type=Wordmark, Color=Blue — the app header): "Smart" in `text/primary`, "Boo" in `accent/primary`; in dark "Smart" is light and "Boo" lavender. Two sharp 3× pictures exported in the Light and Dark modes (the Figma letters are a traced shape, ~240 KB) |
| App icon | `ios/App/App/Assets.xcassets/AppIcon.appiconset`, `public/` | From Figma "Logo / App icon" |
| Cards | `Card.tsx`, section cards | A soft top-to-bottom gradient `surface/panel` → `surface/panel-end` and a light `border/panel-edge` hairline (new Figma Variables); the screen background `surface/canvas` changed in both themes |

## 22. Settings and Your profile (built, Nov 25, 2026)

Figma: ★ Screens → "18 · Settings", "18a · Your profile", "18b · Settings · Dark".

| Component | File | What changes |
|---|---|---|
| **List row** | `ListRow.tsx` | New `iconTone`: **soft** (a pale accent circle with an outline icon — every Settings row in Figma) or **accent** (the filled chip; the primary vet). Settings action rows stay neutral, as the icon-chip rule says |
| **Picker row** *(new)* | `PickerRow.tsx` | A List row whose value opens the iPhone's own picker: a list ("Vaccines & rechecks · 2 weeks before": 3 days, 1 week, 2 weeks, 1 month) or a time wheel ("Daily tasks · 8:00 AM", with Off). Under the row sits an invisible native `select` / time field with the row's label, so VoiceOver and Switch Control work as with any field. No new sheet to design |
| **Switch** *(new)* | `Switch.tsx` | The iOS-style on/off toggle for "AI consent" (today a checkbox). States: on, off, pressed, focus, disabled. Track `accent/primary` when on, `surface/subtle` when off; thumb `surface/card` |
| **Photo pick** *(new)* | `PhotoPick.tsx` | Figma 18a: a 110 circle on `surface/card` with a camera icon and "Add a photo" under it; with a photo, the photo and "Change photo". Takes over the same picker in `PetForm` and `AddPet` later (not in this change) |
| **Segmented control** | `SegmentedControl.tsx` | Used with three options for Appearance: System · Light · Dark |

Appearance is saved with the data and sets `<html data-theme>`; on the iPhone the status bar follows it (`@capacitor/status-bar`).

Screens built from these: **Settings** (profile row, Vets, Reminders, Appearance, About, For testing), **Your profile** (Name, Phone, Email optional, photo, Save), **Add a vet** (Name, Clinic, Phone, Save), **Privacy** and **AI consent** (a text and the Switch).

## 23. Pets, Pet folder and Vaccines (built, Nov 25, 2026)

Figma: ★ Screens → "Pets & Share": "11 · Pets", "12 · Pet folder · Rocky", "13 · Vaccines · Rocky", "14 · Edit profile".

| Component | File | What changes |
|---|---|---|
| **Attention card** | `AttentionCard.tsx` | Moves out of the Pet folder into its own file (it was the Key fact tile's Attention tone). Honey `status/waiting-bg`. With an icon: a status chip, the title, a rose line and up to two buttons (Pet folder: "Rabies & DHPP are overdue" — Book vet / Mark done). Without an icon: a one-line banner with the rose dot (Vaccines: "2 vaccines are overdue. Book a visit with Dr. Lee?") |
| **Key fact tile** | — | Removed: the Pet folder shows key facts as one **Health** list (List rows with a label, a rose overdue line, a weight sparkline as the value) |
| **List row** | `ListRow.tsx` | The value on the right may take up to 3/5 of the row (was 2/5), so "985 141 000 123 456" fits in the Profile list |
| **Sheet header** | `BooSheet.tsx` | Exported, for the vaccine source sheet on the Vaccines screen |

Screens: **Pets** (no "Add a pet" card; the + button adds), **Pet folder** (photo in its flower, facts line with the weight, Share records, Attention card, Health, History with a Search link, Profile with an Edit link), **Vaccines** (new; tapping a vaccine opens the vet paper it came from), **Edit {name}** (Frame colour card, the Vet picked from your vets). A vaccine reminder now opens Vaccines.

## 24. Tell Boo about your pet (built, Nov 25, 2026)

Figma: ★ Screens → "Main flow · tell Boo": 6i Tell Boo, 6j AI consent, 6k Review card · from words, 6l Add a photo, 6m Today · told Boo.

| Component | File | What changes |
|---|---|---|
| **Ask Boo input** | `AskBooInput.tsx` | New: typing in place (`value`, `onChange`, `onSend`), used on Welcome. The field is a real text input; once it has text, the mic becomes a Send arrow (Primary 56) and Return sends |
| **Boo sheet** | `BooSheet.tsx` | AI consent is the short Figma 6j version (mini Boo, one sentence, Continue / Not now). New step "Here's what I found" (6k): the pet Boo heard about as a List row, **Looks right** / **Edit details** (Name, Species, Breed, Date of birth in place), then "Add a photo of {name}?" (6l) |
| **Boo hint** | `BooHint.tsx` | Used on Today (6m) in place of the Boo card while a pet's shots are unknown: "I don't know {name}'s shots yet. Snap the last vet paper?" — Snap a vet paper / Not now (quiet for a week) |

Today's greeting adds the owner's name from Your profile: "Good morning, Anna".

## 25. Empty states (built, Nov 25, 2026)

Figma: ★ Screens → "Welcome & empty states". Each empty screen says what comes next and offers one way forward.

| Component | File | What it is |
|---|---|---|
| **Boo bubble** *(new)* | `BooBubble.tsx` | Boo (96, in a pose) with a speech bubble under him: `surface/card`, card shadow, radius 24, a small tail pointing up at Boo, centred Body text. Props: `pose`, the text, and an optional action under the bubble. Used on the empty Schedule (sleeping) and for a search with no results (reading) |

Where: **Schedule** with no tasks at all ("Nothing planned yet. Reminders show up here once I read a vet paper." — Snap a vet paper); **a new pet's folder** (Health: Boo hint "I don't know {name}'s shots yet. Snap the last vet paper?"; History: "Papers, weights and notes will show up here by date."; Profile: empty values are an **Add** link to Edit); **History search** with no results ("I couldn't find "{query}" in {name}'s records." — Clear search). The camera-off sheet waits for the camera plugin.

## 26. Tab bar: soft selected tab, solid capsule (built, Nov 25, 2026)

Figma: Design system → "Tab bar" (Active × Theme) and the tab bars on the Dark mode screens.

| Component | File | What changes |
|---|---|---|
| **Tab bar** | `TabBar.tsx`, `.tab-capsule` / `.tab-on` in `base.css` | The capsule is solid `surface/card` with the `border/card` hairline and the soft shadow; no background blur. In Figma the dark capsule is the primitive `lavender/900`; the app uses `surface/card` until Figma binds it to a colour role. The selected tab is a soft pill with the filled icon: light `accent/primary-subtle` with `accent/on-subtle`, dark `accent/primary-soft` with `text/primary`. The due dot's ring takes the pill's colour on the selected tab |

The `nav/active-*` variables stay in the tokens: the Segmented control (Week / Month, Appearance) still uses them for its chosen segment.

## 27. Boo replies as a conversation (built, Nov 25, 2026)

Figma: ★ Screens → "Boo": 8 Boo sheet, 8b Which pet, 8c Red flag, 8d Call the vet, 10 Boo answer, 3 Logged.

| Part | File | What it is |
|---|---|---|
| **You said** | `BooSheet.tsx` | Your phrase on the right: a `surface/subtle` bubble (radius 24), Body S, up to 80% wide |
| **Boo says** | `BooSheet.tsx` | The mini Boo (40) and Boo's reply in Body, on the left |
| **Source card** | `BooSheet.tsx` (a List row in a Card) | Where an answer comes from: a soft file icon, "Source: vaccine certificate", "Paws & Claws · Nov 1, 2023", a chevron to the pet's Vaccines (or folder) |
| **Pet tile** | `BooSheet.tsx` | Which pet is this for? A card-like button with the pet's photo (56) and name, three in a row; "Both" shows two photos overlapping |

Every result in the Boo sheet starts with **You said** and **Boo says**. The answer adds the Source card and Book vet / Remind me (a vaccine that is due); the red flag adds **Call {vet}** and **I'll watch {name} — save it**. The sheet title adds the owner's name ("What's up, Anna?"); a saved note reads "Saved to {name}'s notes".

## 28. Share records (built, Nov 25, 2026)

Figma: ★ Screens → "Pets & Share": 15 Pick a set, 16 Pick pets, 17 PDF preview, 17a iOS share sheet.

| Component | File | What changes |
|---|---|---|
| **List row** | `ListRow.tsx` | New `selected`: the row is a radio in a group, tinted `accent/primary-subtle` with a checked circle (Checkbox picture) when chosen, an empty circle when not (Share → "Who is it for?") |
| **Attention card** | `AttentionCard.tsx` | Used on Pick pets: "Rocky's rabies is overdue — the boarding may ask for proof." |

Screens: **Who is it for?** (three sets with soft icons, Next · pick pets), **Which pets?** (the set's name above; each pet with its vaccine status; Make PDF · N pets), **Preview** (the SmartBoo wordmark and date, "{Set} record", a block per pet, "Vet & owner"; Share PDF opens the iOS share sheet). One builder (`lib/shareRecord.ts`) makes both the preview and the PDF (`lib/pdf.ts`, jsPDF + `@capacitor/share`).

## 29. Design hand-off, Nov 25 (built, Nov 25, 2026)

From the design chat's hand-off (Figma ★ Screens and Design system).

| Component | File | What changes |
|---|---|---|
| **Boo bubble** = Boo hint Layout=Centered | `BooBubble.tsx` | Boo and the bubble sit on a "stage": the Boo card's diagonal gradient (`.bg-ai-card`), a 1px `border/ai-card` edge, the card shadow, padding 24 / 16, gap 8. Boo 121 (was 96) on a soft white glow (150, `border/panel-edge` 55%, blur 36) with three four-point sparkles (`accent/primary-soft` 14 and 10, `ai/spark-pink` 8 at 70%), decoration only. Actions stay under the stage. Radius 24: Figma draws 28, which has no radius token yet |
| **Filter chip** | `ui.tsx` `Chip` | Selected = F2: `accent/primary-subtle`, a 1.5px `accent/primary` edge inside, `accent/on-subtle` label (was a solid accent pill). Pressed: `accent/primary-soft` |
| **Summary row · Sparkline** | `PetFolder.tsx` | The weight sparkline is a true 56 × 24 drawing (not stretched) with a dot on the latest weight |
| Screen background | `base.css` | Flat `surface/canvas` in dark too (Figma N2, `lavender/940`): no gradient, haze or glows. The top scroll fade is gone (it washed out the wordmark) |
| Schedule header | `Schedule.tsx` | The "November 2026" eyebrow shows only on an empty Schedule; the month is already above the calendar |

## 30. Boo bubble · Compact (built, Nov 25, 2026)

Figma: Design system → "Boo hint" (377:11903), Layout=Compact.

| Component | File | What it is |
|---|---|---|
| **Boo bubble** | `BooBubble.tsx` | New `compact`: the same stage as Centered, but Boo 88 (was 121), stage padding-top 16 (was 24), the glow a 140 circle (`border/panel-edge` 35%, blur 50), the sparkles 20 higher with Boo. Bubble, tail and actions unchanged. Used only on the empty Schedule, so "Snap a vet paper" sits fully above the tab bar on an iPhone 17 Pro with the month eyebrow kept; empty Search stays Centered |

## 31. Week strip (built, Nov 25, 2026)

Figma: ★ Screens → "Welcome & empty states" → Empty · Schedule, frame "Week strip".

| Component | File | What it is |
|---|---|---|
| **Week strip** *(new)* | `WeekStrip.tsx`, via `Calendar` `look="strip"` | The week as one panel card (radius 24, padding 12, the `.panel-card` gradient, edge and shadow): 7 pill columns 44 × 72, each a button with the short weekday (Caption, `text/secondary`), the date (Body, medium, `text/primary`) and up to 3 dots 4px (`status/waiting-dot` overdue, `status/due-dot` due). The chosen day is the whole pill: `accent/primary-subtle`, a 1.5px `accent/primary` edge inside, weekday and date in `accent/primary`. Used on the empty Schedule (Week), under the month row with ‹ ›; the filled Schedule keeps the Day tiles with pet photos (Figma S1) |

The empty Schedule also drops the "Wednesday, Nov 25" day heading (Figma) and the calendar's big month row (`Calendar monthRow="none"`): the month shows once, as the quiet "November 2026" line over the title, with ‹ › on its right (Anna's pick, variant B). It uses Boo bubble · Compact.

**Boo bubble spacing (both layouts):** Boo is drawn with his soft oval shadow (`look="full"`, 88 × 96 or 121 × 132), then 8, then the tail's 10, then the bubble — 26 from Boo to the card, as in Figma (it was 8).

## 32. Design parity pass (built, Nov 25, 2026)

From comparing every ★ Screens board with the app.

| Component | File | What changes |
|---|---|---|
| **Nav bar** | `ui.tsx` `StackScreen` | The title is centred on the screen, Body medium `text/primary` (Figma "Nav bar"), between Back and the action; was left-aligned Body L |
| **Segmented control** | `SegmentedControl.tsx` | New `tone="quiet"` (Settings → Appearance): a `surface/subtle` track and a white `surface/card` thumb with the card shadow. Schedule's Week / Month stays `accent` |
| **Colour swatches** | `ColorSwatches.tsx` | `allowNone`: a 7th circle, **No frame** (Figma 14 and A2) — the pet's photo without the flower (`Pet.noFrame`, honoured by `PetAvatar`) |
| **Next up** | `Today.tsx` | A pet's vaccines due the same day are one Next up: "Rabies & DHPP", "Rocky · was due Nov 1 · Dr. Lee" (the detail is no longer in the grey line); Done checks them all |
| **Done → toast** | `Today.tsx` | Checking something off on Today shows "{Task} — done" with Undo (Figma 4 "Task done") |
| **Toast** | `Toast.tsx` | Sits at the bottom, just above the tab bar (Figma 3 and 4), not at the top |
| **All good card** | `Today.tsx` | A soft check chip, "All good." (Body medium) and the next thing (Figma 6h) |
| **Task row** | `lib/tasks.ts` `rowDetail` | A vaccine's detail (its name) is not repeated after the title ("DHPP booster", not "DHPP booster · DHPP") |

Overdue line in task rows: just when it was due, in rose, as in Figma ("Cleo · 12:00 PM", "Rocky · Nov 6", Schedule "Cleo · Tue 12 PM"); VoiceOver adds "Overdue". PRODUCT.md updated.
- Section header (Pet folder, Settings): SB/Title 24/32 (was Body L 18), 32 above (Figma: 16 between blocks + 16 section padding), 12 to the card (was ~22: the 44 row of the action link). The link keeps its 44 tap area (-my-6) without making the row taller.
- Measured audit (Figma text sizes and gaps vs the app at 390, Nov 25), fixed:
  - Nav bar (`StackScreen`): 44 high, 16 under the status bar (was 56 with none); content 16 under it on every stack screen (Settings, Share, Vaccines, Add pet, Privacy, AI consent, Pet folder).
  - Pet folder header: name 8 under the photo, the facts line SB/Body S 8 under the name, Share records 24 under it; the Attention card 16 below.
  - Summary rows (List row with a small label on top: Health, Settings vets): the second line is SB/Caption.
  - Section link (Search, Edit): SB/Caption, regular. Filter chips: regular.
  - One-line Attention banner (Vaccines): SB/Body S.
  - Photo link on Edit profile and Your profile: SB/Body Strong; Your profile circle 112, 8 to the link.
  - Add your pet: Heading title → line 6, 16 to the step; Species tile a square (84 at 390) with the photo and label centred; step 2 "Add a photo" 12 under the photo, 24 to Name; "Frame colour" label Caption Strong, 8 to the swatches.
  - Share · Which pets: rows laid out like a Task row (40 photo, 12 between).
  - Share preview: the paper's lines are SB/Caption.
  - Schedule: 24 from the title to Week / Month (Figma 28 = 8 + 20; no 20 token).
- Not fixed: Figma's 20 paddings (Next up, Boo card, Ask Boo field, Schedule block gap) stay 24 until a spacing/20 variable exists; Next up title is Semibold 18 in Figma with no text style (tokens have Regular and Medium only).

## 33. Record sheet (approved Nov 26, 2026)

Figma: ✏️ Drafts → "Record detail sheet · draft · 2026-11-26" (Health note from Talk, Vet visit from a vet paper). Inspired by journal apps where a day opens into its full story.

| Component | File | What it is |
|---|---|---|
| **Record sheet** *(new)* | `RecordSheet.tsx` (inside `BottomSheet`) | One record, opened by tapping it in a pet's History or in Schedule → Happened. Top: the category chip (Timeline item icon), the kind (Body S, `accent/primary`) and the title (Title). The pet row (photo 48, name, day and time). **What you said** (Caption Strong label): the owner's words to Boo, word for word, on `surface/canvas`, radius 16, with "Told Boo · {day}, {time}" (Caption). **Boo asked**: Boo's follow-up question and the answer chips (`Chip role="radio"`, one choice per row, can be changed here). **Details**: the record's detail line. **From a vet paper**: a List row (file icon, the paper's title, clinic · date, chevron) that opens the paper's own record. Bottom: Share (Secondary, Large, share icon) and Delete (Ghost) — deleting shows a toast with Undo. Each block shows only when there is something in it. |

Props: `icon` · `kind` · `title` · `pet` · `when` · `said` (+ `saidWhen`) · `question` + `choices` (rows of two) + `answers` + `onAnswer` · `details` · `paper` ({ picture, pdf: { title, onOpen } } — on a document's own record, a **Vet paper** block: the photo, or a List row that opens the PDF) · `source` ({ title, subtitle, onOpen }) · `onShare` · `onEdit` (an **Edit** button, Secondary Large; the screen then shows the fields in place of the sheet) · `primary` ({ label, onClick }: one filled Large button on top with a check, Done on a task) · `actions` ([{ label, onClick }]: labels of six letters or fewer sit in one row of Medium Secondary buttons with Share and Edit; a longer one, like Stop course, gets its own line) · `onDelete` (Ghost, last). Nov 30, 2026: the buttons used to be a stack of four Large ones with no main action.

Also used (decided Nov 29, 2026): a **task** opens in the same sheet from Today → Coming up and Schedule → To do — kind "Reminder", title, the pet row with the day and time, Details (the dose), Delete ("Deleted from Schedule" + Undo). The record that started a course of meds gets `action` **Stop course** (Secondary, Large) above Delete while the course runs.

Symptom review card (Boo sheet): the "Once" / "Eating fine" chips become answers the owner taps (Once · More than once, Eating fine · Not eating; nothing picked at first), and the title can be corrected before Looks right. The picked answers are saved with the record (shown as its detail, e.g. "Health note · once, eating fine").

Data: `PetRecord` gains `said` (the owner's words to Boo), `question` and `answers`. Older records have none, and their sheet simply has no "What you said".

## 34. Intro (approved Nov 26, 2026)

| Component | File | What it is |
|---|---|---|
| **Intro** *(new)* | `Intro.tsx`, shown by `App.tsx` | A short hello when the app starts on the iPhone, right after the launch screen. It begins exactly like the launch screen (`surface/canvas`, Boo idle at 180 in the centre), then Boo waves — the idle and wave pictures take turns three times — while the SmartBoo logo fades in under him; after about 1.7 s it fades into the app. A tap skips it. With Reduce Motion on, Boo just shows the wave pose and the intro fades out. Only on a cold start in the iPhone app (not when coming back to it); in a browser only with `?intro` in the address, for checking. Props: `onDone`. |

## 35. Quick add (Nov 29, 2026)

No new component: `QuickAdd` in `ui.tsx` is a wrapping row of **Chips** with `role="button"` — Weight · Note · Reminder · Vaccine · Expense. An action chip is filled (`accent/primary-subtle`, `accent/on-subtle` label, no edge), so it doesn't read as an outlined filter chip; with a leading plus icon in the Pet folder (under the header), and `plain` inside Today's Boo card under an "Add by hand" caption: `tone="compact"` — a 36 pill (the tap area stays 44), `accent/primary-subtle` with a 1px `accent/primary-soft` edge, a 14 plus icon and a Caption label. Chosen by Anna from three options on Nov 30, 2026: the filled chip melted into the card's tint, and a white one looked like the field and the status pill. A tap opens that by-hand form in the Boo sheet (`openBoo('hand', '', { what, petId })`).

## 36. Boo reacts (Nov 29, 2026)

No new component. **Tab bar** gets `cheer` (a number that changes when something was just saved): the Boo button hops once (`.boo-hop`, 520 ms; off with Reduce Motion) and shows the `happy` pose for about 1.6 s. Today's "All good." card shows the mini Boo (48, `happy`) instead of the check when tasks were checked off today. Birthdays on Today use **Boo hint** (`pose="happy"`) and a **List row** with the pet's photo in its flower frame.

## 37. Paper tile and the Papers tab (Nov 30, 2026)

Chosen from two rough layouts in chat ("Records feed" vs "Papers shelf"); no Figma frame yet.

| Component | File | What it is |
|---|---|---|
| **Paper tile** *(new)* | `PaperTile.tsx` | One vet paper on the Papers shelf. A 4:3 window with the kept photo (cropped from its top, where the clinic's header is), or with no picture (a PDF, or a paper from before originals were kept) a small drawn sheet of paper on `surface/subtle` (Nov 30): `surface/card`, radius 8, the soft card shadow, a 40 category chip with the kind's icon (`paperIcon(title)` in `lib/papers.ts`: syringe, bag, stethoscope, pulse, pill, file) and three short `border/card` lines (a PDF shows a tiny "PDF" in place of the last one); radius 16, a 1px `border/card` edge inside. Under it the title (Body S Strong, one line) and a grey line (Caption), e.g. "Rocky · May 6". A real button; the whole tile is the tap area. Props: `title` · `meta` · `picture` · `icon` · `pdf` · `onOpen`. |

**Tab bar**: Today · Papers · Pets. Papers uses `file-text`, and `file-text-fill` when selected: the sheet filled, its folded corner left as an outline, the three text lines cut out of the fill (drawn in code on Nov 30, 2026; not in Figma yet). The overdue dot moved to Today.

## 38. Text field · multiline (Nov 30, 2026)

**Text field** gets `multiline`: the same field as a four-line text area (no resize handle), for Care notes in Edit pet. Same label, states and tokens as the one-line field.

## 39. Contrast and touch-target pass (Nov 30, 2026)

Measured on nine screens and the Boo sheet, form and task sheet, light and dark: every text at least 4.5:1 (3:1 for large), every tap target at least 44 × 44. Fixed in this pass:
- Boo sheet, the highlighted **Talk** tile: its label is `accent/on-subtle` (5.4:1 on `accent/primary-subtle`); `accent/primary` there was 4.1:1.
- Boo sheet, the typing field's placeholder on `surface/subtle`: `text/secondary`; `text/tertiary` was 4.2:1 in dark.
- **Segmented control**: a 52 track with 4 inside, so each segment is 44 high (it was 38).
- **Text link** (e.g. Edit in a nav bar): at least 44 wide as well as high.
- **Chip** gets `tone` for action chips: `filled` or `compact` (see §35).

## 40. Photo step and the cut-out (Nov 30, 2026)

Figma: page "✏️ Drafts" → section "Add pet · photo, welcome, passport · draft · 2026-11-30" (P1, P2). No new component.
- **Pet avatar** gets size `photo` (200), for the photo step of Add your pet.
- A cut-out photo (a PNG with a see-through background, made by `petPhoto` in `src/lib/photo.ts`) sits on the pet's frame colour inside the flower; a plain photo fills the circle as before.
- The cut-out itself is a small native plugin, `PhotoCutout` (`ios/App/App/PhotoCutout.swift`, Apple Vision, iOS 17+), registered in `AppViewController`. On older iOS, in the simulator and on the web it returns nothing and the plain photo is used.
- The same `petPhoto` is used in Edit pet and in Boo's photo step.

## 41. Pack card (Nov 30, 2026)

Figma: page "✏️ Drafts" → section "Add pet · photo, welcome, passport · draft · 2026-11-30", frames "W2 · Pack card" (light, dark, no photo). Chosen by Anna after Dribbble research (collectible cards, badges); replaces W1 and the Pet passport draft.

| Component | File | Props | Notes |
|---|---|---|---|
| **Pack card** *(new)* | `PackCard.tsx` | `pet` · `subtitle` (species · breed) · `stats` (`{ value, label }[]`, up to three) · `animated` (the arrival motion) | A 310 card (radius 24) with a gradient from `pet/<colour>` to `pet/<colour>-deep`, a soft white shine band and four sparkles (`pet/animal`). A cut-out photo pops 40 over the card's top edge, behind the info panel; a plain photo fills the card's top (radius 24 at the top); no photo → the species drawing (`PetPlaceholder`). Info panel: `surface/card`, radius 16, the name (SB/Display), the subtitle (SB/Body S, `text/secondary`) and the stats (value SB/Body Strong, label SB/Caption). Boo (mini, wave, 64) at the bottom-left corner. All of it is decorative except the text; the card reads "{Name}'s pack card". Motion (`.pack-in`, `.pack-pop`, `.pack-shine`): rises and turns in (600 ms), the pet pops up (450 ms, 250 ms later), the shine crosses once; none with Reduce Motion |

`lib/packCard.ts` draws the same card on a canvas (2×) for **Share card**: a PNG through the iOS share sheet (a download in a desktop browser), with "Made with SmartBoo" under the card.

## 42. Care sheet and Daily routine (Nov 30, 2026)

Figma: page "✏️ Drafts" → section "Pet sitter · care sheet · draft · 2026-11-30" (Care sheet · Letter, CS1 Dates, CS2 Daily routine). No new component.
- **Share → Pet sitter** gets the dates step (two date Form fields, an error under To when it is before From or over 28 days) and a care sheet preview: a Card with the logo, the pet (Pet avatar 40) and a small grid (a table: Every day, the first seven days as narrow weekday columns, a 10 × 10 box with a 1px `border/control` ring per day, "–" in `text/tertiary` where there is nothing to do). The PDF itself is drawn in `lib/careSheetPdf.ts` with the light theme's colours.
- **Daily routine** (`screens/Routine.tsx`, `/pets/:id/routine`): rows inside a list Card (time in `accent/primary` Body Strong, 72 wide; title Body; details Caption `text/secondary`; chevron), a Secondary **Add to routine** button with a plus, and a Bottom sheet with Time / What / Details, Save and Delete (Ghost). Opened from a List row in Edit pet → Care.
- **Fill it in** (Nov 30): a Boo hint (Primary + Ghost) above Add to routine while the routine is empty and there are care notes; Boo's finds come up in a Bottom sheet — a list Card of rows with a Checkbox (the whole row is the tap target, `role="checkbox"`), the time, title and details — with Add {N} (Primary Large, disabled at 0) and Not now. Without AI consent the sheet first shows the same consent as the Boo sheet (Figma 6j).

## 43. Ticking off a task (Nov 30, 2026)

No new component.
- **Checkbox** gets `quiet`: checked as a soft circle (`accent/primary-subtle` with an `accent/on-subtle` check) for done tasks, so what is still to do stays the brightest thing in a list; a choice (Share · Pick pets, Boo's routine finds) keeps the solid `accent/primary` circle. The check pops in (`.check-pop`, 220 ms).
- **Task row**: the title alone on the first line; the second line is the meta, then " · " and the detail (dose, amount). Done: title crossed out and both lines in `text/tertiary`. Waiting: only the meta part is rose and medium; it says "{n} days late" (`taskMeta`).
- **Today · Coming up**: a ticked row stays checked and crossed out for 1 s, then folds away in 300 ms (`.task-fold`, the row's height to 0 and its opacity to 0); "N done today" counts it then, and the number nudges (`.count-bump`). With Reduce Motion the row just goes, and nothing scales.
- **Schedule** (Nov 30): To do keeps the day in time order with done rows in place (overdue still first); on today an **Overdue** section (the same Section card, the count on the right) lists open tasks from earlier days.

## 44. Audit fixes (Nov 30, 2026)

No new component.
- **Pack card** also opens from the Pet folder: tap the pet's photo in the header (a button under the avatar, "{Name}’s pack card"; the add-photo badge stays its own button) → a Bottom sheet with the card (animated), **Share card** and **Done**. Subtitle and stats come from `packCardFacts(pet, pets, weight)` in `lib/packCard.ts` (Add your pet passes the weight just entered, the folder the latest weight record).
- **QuickAdd** `plain`: compact chips (Chip `tone="compact"`, 36 pills in 44 tap areas), used in the Boo card on Today and in the Pet folder under the Attention card, above Health. Without `plain` the chips are filled (Today with Boo's hint in place of the Boo card).
- **Icon chips** in dark lose the ring and **Paper tile** draws a sheet for a paper with no picture (see their rows above).

## 45. No flower; Sticker or Photo (Dec 1, 2026)

The flower frame is gone everywhere. One round shape for every pet:

| Component | File | What changes |
|---|---|---|
| **Pet avatar** | `PetAvatar.tsx` | No petals. `petals` is replaced by `color` (the pet's colour, for the placeholder). No photo → the species drawing in a circle of the pet's colour (as on Pets). A plain photo → the photo in a circle. A **sticker** (a cut-out, `isCutout`) → the pet alone, no circle and no colour behind it, with a thin white outline (`pet/animal`: white, off-white in dark) and a soft shadow (`.pet-sticker`). The due dot, the initial badge and the add-photo badge stay where they were |
| **Photo style choice** *(new)* | `PhotoStyleChoice.tsx` | `sticker` and `photo` (the two versions of one picked photo, as data URLs) · `value` (`'sticker' \| 'photo'`) · `onChange`. Two tiles side by side in a radio group ("Photo style"): the sticker version, and the plain photo in a circle, labelled **Sticker** and **Photo** (SB/Caption). Same look as the Species tile: `surface/card`, 1px `border/card`, radius 16; selected = `accent/primary-subtle` fill + 1px `accent/primary` edge. Tap area ≥44, focus outline on each tile. Shown on Add pet's photo step and in Edit pet after picking a photo, only when the pet could be cut out |
| **Colour swatches** | `ColorSwatches.tsx` | **No frame** is no longer offered (`allowNone` is not used): there is no frame to leave out. `Pet.noFrame` stays in the data and is ignored |

The pet sitter's care sheet draws a sticker without the coloured circle as well.

After **Done** on "Welcome to the pack", **Pets** opens. Pets lists the newest pet first; the one just added glows softly once (`.row-new`, off with Reduce Motion).

## 46. Pet cards on Pets (Dec 1, 2026)

Figma: page "✏️ Drafts" → section "Pets · pet cards FINAL · 2026-12-01" (the hand-off; v3–v6 above it are the explorations). The Pets list of rows becomes cards that show the pet itself. No circles and no colour behind a sticker.

| Component | File | Props | Notes |
|---|---|---|---|
| **Pet card** *(new)* | `PetCard.tsx` | `pet` · `color` (the pet's colour) · `size` (`hero` \| `big` \| `compact`) · `meta` ("Beagle · 7 y · 24 lb") · `nextUp` (`{ label, overdue }`, from `petStatus`) · `last` (hero only: `{ when, what }`, from the last record) · `onClick` (opens the pet folder) · `data-state` | The whole card is one button ("{Name}"), with the chevron at the right. **Card**: the Card look (`panel-card`, radius 24), padding 16, gap 12. **Picture**, by the kind of photo: a **sticker** (`isCutout`) stands on the card's top edge, fitted whole into a stage box (big 176 × 124, its left edge at the card's padding; hero 240 × 184, centred; compact 80 × 88 on the left part, rising at most 12 over the row), bottom-aligned, never cropped; the card covers its bottom 10 px; a soft ground shadow (an ellipse 70% of the sticker's width × 8, `glass/shadow`, blurred) sits on the card's edge; nothing else behind it. A **plain photo** fills the card's left part edge to edge (big 148 wide, compact 76; hero: the top of the card, 200 high), cover. **No photo**: the same part with a gradient from `pet/<colour>` to `pet/<colour>-deep` and the species drawing (`PetPlaceholder` bare, 100; compact 50). **Text**: name (hero SB/Display, big SB/Title, compact SB/Body Strong), meta (SB/Body S, compact SB/Caption, `text/secondary`). **Next up**: big and hero = a tile (radius 16, padding 12 × 8): "Next up" (SB/Caption `text/secondary`) over the status (SB/Body Strong); overdue = `status/waiting-bg` with a 1px `status/waiting-border`, an 8 px `status/waiting-dot` and `status/waiting-text`, otherwise `surface/subtle` and `text/primary`. Compact = at the right: overdue a honey pill (`status/waiting-bg`, 1px `status/waiting-border`, a dot, SB/Caption medium `status/waiting-text`), upcoming SB/Caption medium `text/primary`, "All good" SB/Caption `text/secondary`. Hero adds a second tile with the last event (when over what). States: pressed, focus outline on the card, the `.row-new` glow for a pet just added |
| **Add row** | `PetList.tsx` | — | Under the one-pet hero: a Card with a dashed 1.5px `border/control` edge holding a List row (plus icon, "Add a pet", chevron). Not a new component: the dashed edge is a `variant="dashed"` on **Card** |

**Which layout** (Pets): 1 pet → the hero; 2 or 3 pets → big cards (the list scrolls when a third card does not fit); 4 or more → compact rows. Newest pet first, as now.

**A sticker cut at the photo's edge** (the pet ran out of the frame, e.g. a fish whose nose is outside the photo): the cut-out then has a hard straight side. `lib/photo.ts` finds it by looking at the sticker's own pixels (a long run of solid pixels along its left, right or top edge), so it works for stickers saved before this change too.
- In the photo step (Add pet, Edit pet, Boo), such a photo starts on **Photo** in the Sticker / Photo choice; the owner can still pick Sticker.
- If the owner picks Sticker anyway, that side fades out over its last 12 px (`mask-image`). The bottom is never faded: the card hides it.

## 47. Coming up in the pet folder (Dec 1, 2026)

No new component.
- **Pet folder** gets a **Coming up** section (Section title + "See schedule") between Health and History: a list Card of Task rows with everything still to do for this pet — reminders, vaccines, meds — overdue first, then by date, the first five. Daily chores stay in Schedule. A tap on the circle ticks it off; a tap on the row opens the task.
- **Task row** meta says when a task repeats: "Dec 15 · Every month", "6 days late · Every month" (`taskMeta`), everywhere a task row shows.

## 48. Checkbox, square, and the Radio mark (Dec 1, 2026)

A tick, a pick of several and a pick of one now look different:

| Component | File | What changes |
|---|---|---|
| **Checkbox** | `Checkbox.tsx` | New prop `shape`: `circle` (default) ticks off a task — done / not done (Task row on Today, Schedule, the pet folder), as in Apple Reminders. `square` (24, radius 8, the same fills and check; the 44 tap area and its focus outline are radius 16) is a choice where **several** can be picked: Share · Pick pets, Boo's routine finds, "I don't know the exact date" in Add your pet |
| **Radio mark** *(new)* | `Checkbox.tsx` (`RadioMark`) | One choice of **several**: an empty 24 circle (`surface/card`, 1.5px `border/control`), or a solid `accent/primary` circle with an 8 dot in `text/on-accent` when chosen. Only the picture: the row is the radio. Used by List row `selected` (Share · Who is it for?) |

## 49. Pet folder regrouped; Share with (Dec 1, 2026)

The pet folder's one long Health list mixed health facts, care, people, money and an action, and "Share records" hid five different records behind one button. Facts and actions are now apart, in short groups, in order of urgency.

| Component | File | Props | Notes |
|---|---|---|---|
| **Action tile** *(new)* | `ActionTile.tsx` | `icon` · `label` · `onClick` · `data-state` | One thing to do, named by its purpose: a 104-wide tile (`surface/card`, 1px `border/card`, radius 16, padding 12 × 8) with a 20 icon in a 40 soft circle (`accent/primary-subtle`, `accent/on-subtle`: an action icon stays neutral) over the label (SB/Caption medium). Pressed = `surface/subtle`; focus outline on the tile. Used in a swipeable row |

**Pet folder**, top to bottom: header (photo, name, facts) → Attention card → add-by-hand chips → **Share with** → **Coming up** → **Health** → **Care** → **Vet and insurance** → **History**.
- **Share with** replaces the "Share records" button: a swipeable row of Action tiles, one per record — Boarding, Pet sitter, New vet, Insurance, Emergency (`short` in `SETS`). A tile opens Share for this pet with that record picked (`/share?pet=…&set=…`): "Who is it for?" and "Which pets?" are skipped, and Back from the first screen returns to the pet's folder. Pet sitter lands on the care sheet itself, with "When are you away?" as a card on top of it (From and To side by side, pre-filled with tomorrow and five days; the sheet follows them; there is no separate dates step any more). Insurance lands on "Which visit?".
- **Health** keeps the health facts only: Vaccines, Meds now, Weight, Allergies.
- **Care** (new group): Care notes and **Daily routine** ("3 things a day", or Add), which opens the routine screen; both feed the Pet sitter care sheet.
- **Vet and insurance** (new group): Vet (Call), Insurance, Spent this year. With a claim to file, Insurance opens the claim pack; otherwise Edit.
- **Vaccines · Share** opens the Boarding & groomer record for this pet.
- Papers still opens the general Share ("Who is it for?").

## 50. Care sheet 2.0 (Dec 2, 2026)

Figma: page "✏️ Drafts" → section "Pet sitter · care sheet 2.0 · draft · 2026-12-01" (`755:29385`). Design and copy approved by Anna on Dec 2. Share → Pet sitter (and the Pet sitter tile in a pet's folder) lands on one screen, **Care sheet**: everything visible and editable in place, no dates question first. Without dates it is a plain instruction; with dates every item gets a box per day and the things due in those days are added.

| Component | File | Props | Notes |
|---|---|---|---|
| **Routine card** *(new)* | `RoutineCard.tsx` | `when` (time line) · `title` · `detail` · `photo` · `icon` (a category chip, Meds now) · `note` · `days` (`{ label, on }[]`, the day strip) · `onClick` · `data-state` | A Card (`surface/panel`, `border/card`, radius 24, padding 16, gap 12): when (SB/Caption Strong, `accent/primary`), what (SB/Body Strong), details (SB/Body S, `text/secondary`), a 72 photo (radius 16) on the right. With `days`, a hairline and the **Day strip** under it. With `onClick` the whole card is a button (opens the edit sheet) |
| **Day strip** *(new)* | `DayStrip.tsx` | `days` (`{ label, on }[]`) | 44 columns spread across the card: the weekday (SB/Caption, `text/secondary`) over a 24 square box (unchecked, the square Checkbox look) on the days it is due, a dash (`text/tertiary`) on the others. A preview, not tappable: the sitter ticks on paper. More than 7 days: the strip swipes sideways |
| **Dates away** *(new)* | `DatesAway.tsx` | `range` (`"Fri, Dec 5 – Tue, Dec 9"`) · `days` · `onOpen` · `onClear` | Off: a soft 36 pill in a 44 tap area (`accent/primary-subtle`, 1px `accent/primary-soft`, calendar 16 + "Add dates away", SB/Caption `accent/on-subtle`) with "Optional. Each day then gets a box to tick." under it. On: a 44 pill (`surface/card`, 1px `border/control`): calendar 20 `accent/primary`, the range (SB/Label S Strong), "5 days" (`text/secondary`) and × in its own 44 square ("Remove dates") |
| **Weekday picker** *(new)* | `WeekdayPicker.tsx` | `value` (0 = Sunday … 6) · `onChange` · `multiple` | Seven 44 round toggles S M T W T F S (each reads its full name). On: `accent/primary` + `text/on-accent`; off: `surface/card` + 1px `border/control`. One day (Every week) or several (Some days) |
| **Routine item form** *(new)* | `RoutineItemForm.tsx` | `item` · `isNew` · `onSave` · `onDelete` | Inside a Bottom sheet: **What**, **Details** (Form fields), **How often** (Filter chips as radios: Every day · Every other day · Every week · Some days), **Time**; Every other day adds **Next time** (a date field beside Time); Every week and Some days add the Weekday picker. **Photo · shows the sitter how**: a dashed 72 slot + **Add photo** (Secondary, camera), or the 72 photo + **Replace photo** and **Remove** (Ghost). **Delete** (Ghost Large, not on a new item) and **Save** (Primary Large). Used on the Care sheet and in Edit pet → Routine |
| **Routine list** *(new)* | `RoutineList.tsx` | `petName` · `kind` · `groups` · `ideas` · `onEdit` · `onAdd` · `emptyExtra` | A pet's routine in its groups (a group label SB/Caption `text/secondary`, 8 above the Routine cards, 8 between), **Add to routine** and the species ideas ("Often on a dog’s list", up to three compact Chips). Empty: the card "What does {Name} need each day?" with all the ideas, then `emptyExtra` (Boo's Fill it in). Used on the Care sheet and in Edit pet → Routine |
| **Contact row** *(new)* | `ContactRow.tsx` | `name` · `phone` | A row in a list Card: name (SB/Body Strong) over the phone (SB/Body S, `text/secondary`), a Call Icon button (Secondary, 40 in 44) on the right that opens `tel:` |
| **Care pet header** *(new)* | `CarePetHeader.tsx` | `pet` · `color` · `meta` | The pet at the top of its care sheet: a sticker fitted whole in 80 × 80, or the photo 80 × 80 radius 24 (no photo: the species drawing in the pet's colour), name SB/Display, meta SB/Body S `text/secondary`, gap 16 |

**Care sheet** (Share, set Pet sitter), top to bottom, per pet:
- Care pet header → **Dates away** (the range opens a Bottom sheet with From and To, up to 28 days).
- **Routine**: groups in this order — Every day · Every other day · Every week · Some days · While you’re away (dates only). Inside a group by time, untimed last. A Routine card per item (Every week "Sundays · 10 AM", Some days "Mon, Thu · 10 AM", While you’re away "Sun, Dec 7"). Then **Add to routine** (Secondary, full width) and the species ideas: "Often on a dog’s list" + compact Chips (ideas already in the routine are hidden, up to three). A chip opens the edit sheet pre-filled.
- Empty routine: a Card with "What does Rocky need each day?", "Add it once. It goes into every care sheet you share.", all the species ideas and Add to routine; with care notes, Boo's "I can fill this in…" hint under it.
- **Meds now** (only with a current daily med or course): Routine cards with the pill chip, "9 AM · Every day", name and dose, "until Dec 19", "Filled in from Rocky’s meds."
- **Good to know** (Edit → care notes): the allergy as a honey pill (`status/waiting-bg`, `status/waiting-border`, alert icon + "Allergic to chicken"), then the care-note lines with hairlines. Empty: "Add care notes" with "Hiding spots, habits, what scares him. Anything a sitter should know." Photos on these lines are left for later (care notes are one text).
- **If something’s wrong** (once, after the pets): Contact rows for the pets' vets, the vets from Settings and the owner.
- **Share PDF** (Primary Large) fixed at the bottom.

**Routine item** data: `often` (`day` · `other` · `week` · `days`; none = every day, so older routines keep working), `weekdays` (0–6), `next` (the anchor day for Every other day), `photo` (a small JPEG, like a pet's photo).

**PDF** (`lib/careSheetPdf.ts`, US Letter, always light): the same groups; Meds now is a group of the table; a 32 photo (radius 8) per row that has one; with dates a box per day it is due and a dash on the others; without dates a when column instead of the days. Good to know and If something’s wrong at the bottom, then lines for the sitter's notes. Meaning never rides on colour alone (boxes vs dashes, the allergy with an icon and words).

**Species ideas** (approved Dec 3): dog — Breakfast, Walk, Dinner, Brush teeth, Play time, Brush coat · cat — Breakfast, Dinner, Fresh water, Clean the litter box, Play time, Brush coat · rabbit, guinea pig, chinchilla — Fresh hay, Fresh greens, Fresh water, Pellets, Spot-clean the cage, Time out of the cage · hamster, rat — Food, Fresh water, Spot-clean the cage, Play time · ferret — Breakfast, Dinner, Fresh water, Clean the litter box, Play time · hedgehog — Dinner, Fresh water, Check the heat, Spot-clean the cage · bird, parrot — Fresh food, Fresh water, Time out of the cage, Cover the cage at night, Clean the cage · fish — Feed, Check the water temperature, Lights on, Lights off · turtle — Feed, Basking lamp on, Fresh water, Check the water temperature · lizard (bearded dragon) — Mist the tank, Check the heat lamp, Fresh greens, Feed crickets, Bath, Spot-clean the tank · snake — Fresh water, Check the heat, Check the humidity, Spot-clean the tank · frog — Mist the tank, Feed, Fresh water, Check the temperature · other — Food, Fresh water, Clean up.

## 51. Pet stickers and ten pet colours (Dec 7, 2026; approved by Anna)

Figma: page "✏️ Drafts" → section "Pets · stickers v2 · Anna's style · draft · 2026-12-07" (`801:35334`): the 17 drawings (14 traced from Anna's reference sheet, rat, chinchilla and frog drawn to match, a heart on Other's box) and the frames "Pet colours · 10 · Light / Dark". A pet without a photo is now a **drawn sticker**: the species, chubby and round, in the pet's colour with cream patches and a dark line, with a white sticker border. It replaces the species drawing in a circle (`PetPlaceholder`, `petAnimals.ts`), which is deleted.

**Colours.** Ten, in two rows of the swatches: Natural — **Cream** (`pet/cream`), **Honey** (`pet/butter`), **Ginger** (`pet/ginger`), **Cocoa** (`pet/cocoa`), **Smoke** (`pet/slate`), **Charcoal** (`pet/charcoal`); Fun — **Lavender**, **Mint**, **Pink**, **Sky** (`pet/ocean`). The token names from Figma stay as they are (butter, slate, ocean); only the labels change, so stored pets keep their colour. New tokens (from Figma, `npm run tokens`): `pet/cream|ginger|cocoa|charcoal` and their `-deep`; `pet/<c>-fur` for all ten (the sticker's fill, the same in Light and Dark, so a sticker stays light on a dark screen); `pet/patch` (cream patches). The sticker's line is `pet/animal-eye` (navy/900) and its border `pet/animal` (white; off-white in Dark).

| Component | File | Props | Notes |
|---|---|---|---|
| **Pet sticker** *(new)* | `PetSticker.tsx`, drawings in `petStickers.ts` | `species` · `color` · `edge` (default on) | An SVG that fills its box (square, the animal centred, never cropped). Layers: the border (the silhouette with a thick `pet/animal` stroke), the edge (the same silhouette in `pet/animal-eye` at 16%, 1.2% lower: a soft shadow so the sticker reads on white), the body in `pet/<c>-fur`, the patches in `pet/patch`, the lines, eyes and mouth in `pet/animal-eye`; Other's heart in `pet/pink-fur`. Decorative (`aria-hidden`); the name is read elsewhere. Works from 20 to 240 |
| **Pet avatar** | `PetAvatar.tsx` | — | No photo → the Pet sticker, no circle and no colour behind it, like a cut-out photo. Small sizes (24 and less) drop the edge |
| **Pet card** | `PetCard.tsx` | — | No photo → the Pet sticker treated like a cut-out sticker: it stands on the card's top edge in the same stage box, with the same ground shadow; the coloured gradient part is gone |
| **Pack card** | `PackCard.tsx`, `lib/packCard.ts` | — | No photo → the Pet sticker pops over the card's top edge like a cut-out. The card keeps its `pet/<c>` → `pet/<c>-deep` gradient. The shared picture draws the same |
| **Care pet header** | `CarePetHeader.tsx` | — | No photo → the Pet sticker fitted in 80 × 80 (also in the care sheet PDF) |
| **Species tile** | `SpeciesTile.tsx` | — | The Pet sticker, 48, in the species' own colour (below) instead of the drawing in a circle |
| **Colour swatches** | `ColorSwatches.tsx` | — | Ten circles in two rows of five (Natural, then Fun), each 32 in a 44 tap area, the same chosen ring. Labels above. The group label is "Color" (Dec 9; American spelling, there is no frame) |

**Species' own colours** (the Species tile, and the first pick for a new pet): dog Honey, cat Ginger, rabbit Cream, hamster Honey, guinea pig Cocoa, rat Smoke, chinchilla Smoke, ferret Cream, hedgehog Cocoa, bird Honey, parrot Mint, fish Sky, turtle Mint, lizard Mint, snake Lavender, frog Mint, other Pink. A new pet gets its species' colour if no pet of that species has it, else the next free one of the ten. Boo never picks a colour from a photo.

**Data.** `PetColor` gains `cream`, `ginger`, `cocoa`, `charcoal`; the backup accepts them. Nothing to migrate. Sample pets: Rocky Cocoa, Milo Ginger, Cleo Cream, Tank Sky, Bella Honey.

## 52. Packing list on the care sheet (Dec 11, 2026; approved by Anna)

Figma: page "✏️ Drafts" → section "Pet sitter · packing list · draft · 2026-12-11" (`878:132505`): the care sheet with the new block in Light and Dark, and the PDF page "Rocky’s things". The care sheet told the sitter what to do; the packing list is for the owner: what to hand over with the pet, ticked off while packing.

| Component | File | Props | Notes |
|---|---|---|---|
| **Packing list** *(new)* | `PackingList.tsx` | `kind` · `rows` (`{ id, title, from, packed }[]`) · `ideas` · `onToggle` · `onOpen` · `onAdd` · `data-state` | A Card (`surface/panel`, radius 24, padding 16) with a row per thing: a round Checkbox (24 in a 44 tap area) and the title (SB/Body Strong) over where it came from (SB/Caption, `text/secondary`: "From routine", "From meds", "From papers"). A packed row: the solid check, the title struck through in `text/secondary`. The text is its own button (opens the item sheet), so the row has two tap targets, each at least 44 high. Under the card the species ideas ("Often in a dog’s bag", up to three compact Chips; ideas already in the list are hidden) and **Add an item** (Secondary, full width). Nothing in the list: no card, all the ideas and the button |
| **Packing item form** *(new)* | `PackingItemForm.tsx` | `title` · `from` · `isNew` · `onSave` · `onDelete` | Inside a Bottom sheet: **What** (Form field) with Save; an existing item also has Delete. A thing the app put in (`from`) can't be renamed: its title and source as text, and Delete |

**On the care sheet** (per pet): Care pet header → Dates away → **Packing list** (section title, with "2 of 7 packed" SB/Caption `text/secondary` on the right) → Routine → …

**What the app puts in by itself** (no AI; only what the pet's folder has):
- **Food** when the routine has a feeding item (breakfast, dinner, feed, food, meal, hay, pellets, greens…); with dates away "Food · 8 days". From routine.
- Each med in **Meds now**, name and dose. From meds.
- **Vaccine papers** when a vaccine has its vet paper kept. From papers.

The owner can delete any of them; a deleted one does not come back.

**Data.** `Pet.packing`: `{ id, title, packed?, key?, off? }[]`. The owner's things have no `key`. One the app put in is stored only once it is ticked or deleted, under its `key` (`food`, `med:<id>`, `papers`), with `off` when deleted. The backup carries it.

**Species ideas** (to be checked by Anna): dog — Leash and harness, Bowls, Bed, Favorite toy, Treats, Poop bags, Crate · cat — Carrier, Litter box, Litter, Bowls, Bed, Favorite toy, Treats · rabbit, guinea pig, chinchilla — Cage, Hay, Bedding, Water bottle, Hideout, Treats · hamster, rat, ferret, hedgehog — Cage, Bedding, Water bottle, Hideout, Treats · bird, parrot — Cage, Cage cover, Perch, Toys, Treats · fish — Fish food, Water conditioner, Net · turtle, lizard, snake, frog — Tank, Heat lamp, Thermometer, Water dish, Spray bottle · other — Bowls, Bed, Treats.

**PDF** (`lib/careSheetPdf.ts`): a pet with a packing list gets one more page after its care sheet pages, under the same header and pet: **"Rocky’s things"** with two columns of boxes, **Got it** (the sitter ticks what they were handed) and **Back** (ticked when it comes home). Food and meds get used up, so they have a dash under Back. A long title is cut with "…"; a long list goes on to the next page. The owner's own ticks are not printed: the boxes are the sitter's.

**Tell Boo about the trip** (Dec 11; approved by Anna). The owner can say or type the whole thing and Boo fills the sheet in. On the care sheet, under Dates away, for each pet:

| Component | File | Props | Notes |
|---|---|---|---|
| **Trip ask field** *(new)* | `TripAsk.tsx` (`TripAskField`) | `placeholder` · `onClick` · `data-state` | A 56 pill (`surface/card`, 1px `border/card`): the mini Boo (40) and "Tell Boo about the trip…" (SB/Body, `text/secondary`). A button: it opens the form in a Bottom sheet |
| **Trip ask form** *(new)* | `TripAsk.tsx` (`TripAskForm`) | `label` · `placeholder` · `value` · `onChange` · `onSend` · `busy` · `listening` · `onTalk` | A four-line Form field (the iPhone keyboard's dictation works in it), a mic Icon button (Soft; Primary while it listens, with "Listening…" beside it; what is heard goes into the field after what was typed; no mic where the browser can't listen) and **Send** (Primary Large; loading while Boo reads) |
| **Trip review** *(new)* | `TripReview.tsx` | `petName` · `groups` (`{ title, rows: { key, when, title, detail, keep }[] }[]`) · `onToggle` · `onAccept` · `onCancel` | "Care sheet for Milo" / "Untick anything that isn’t right.", then up to three groups, each only when Boo found something: **Dates away** (one row), **Routine** (when in `accent/primary`, what, details) and **Packing list**. Rows are square Checkboxes in a list Card, ticked to start with. **Looks right** (Primary Large, off when nothing is ticked) · **Not now** (Ghost) |

Flow (`screens/CareSheetBoo.tsx`): the field → the form → the one-time AI consent if it wasn't given → Boo reads (`/api/boo`, type `trip`, `server/boo/trip.ts`) → the review → **Looks right** saves the ticked lines: the dates become the sheet's dates away, routine items are added to the pet's routine, things to its packing list; a toast "Added to Milo’s care sheet". Nothing is saved before that. Nothing found: a toast "I didn’t catch anything for the care sheet. Try again." Offline, the daily limit and a failed read use Boo's usual lines.

Boo's rules here (checked by `evals/boo/trips.mjs`, `node scripts/boo-eval.mjs --only=trips`): only what the owner said, never a made-up date, time, task or thing; something to DO is routine, an OBJECT to hand over is a thing ("feed twice a day" vs "bring the food"); a medicine never goes into the routine and never with a dose (meds come from the pet's records), though "pack the ear drops" is a thing by its name; habits, don'ts and contacts are left out. The app then drops what the pet already has (the same routine item at the same time, the same thing), cuts a stay to 28 days, and keeps "every other day" only when the first day away is known.

**Changing a line on the review (Dec 12, 2026; asked by Anna).** On Boo's trip review a line can be changed, not only unticked: the checkbox ticks it as before, and the line's text (a chevron on the right) opens it in the form the care sheet already has: Dates away → "When are you away?", a routine line → the Routine item form (Delete takes the line off the review), a thing → the Packing item form. Save goes back to the review; nothing is kept until "Looks right". The hint reads "Untick anything that isn’t right, or tap a line to change it." `TripReview` gets `onEdit(key)`; without it the whole row is one checkbox as before.

## 53. Boo sees the whole picture (Dec 11, 2026; approved by Anna)

Step 1 of "smarter Boo". Boo stays a bottom sheet; no new components. With a phrase the app now also sends what is still to do (open tasks, soonest first) and the meds being given now, and what was checked off today, and Boo's answer to a question carries its **topics** (one per thing asked). The AI only says what was asked and points to ids; every answer is written by the app from its own records (`src/lib/booAnswers.ts`), so no name, number or date in an answer comes from the AI.

| Asked | Topic | Boo says |
|---|---|---|
| "What's due this week for Milo?" | `due` | "This week for Milo: Flea drops (5 days late), Ear drops today at 8 PM, Rabies Fri." Up to five things, then "and 2 more"; a thing that comes back is listed once. None: "Nothing due for Milo this week." |
| "What's due this week?" (no pet) | `due` | Every pet with something: "This week: Milo — Flea drops (5 days late); Cleo — Bloodwork recheck tomorrow." Boo does not ask which pet. None: "Nothing due this week." |
| "Anything today / tomorrow / this month?" | `due` + period | "Today for Milo: …", "Tomorrow: Cleo — Bloodwork recheck." Overdue things count for every stretch but tomorrow. No period said: this week |
| "When is Rocky's grooming?" | `task` | "Book grooming is on Fri, Dec 18 at 3 PM — in 7 days." Today: "… is today at 3 PM." Overdue: "… was due on Fri, Dec 4 — that's 7 days ago." |
| "What meds is Milo on?" | `meds` | "Milo is on Ear drops: Mon, Wed, Fri, until Dec 16." Several: "Milo is on Revolution Plus & Ear drops (Mon, Wed, Fri, until Dec 16)." How often is said only when the records say it. None: "Milo isn't on any meds right now." |
| "How much does Milo weigh?" | `weight` | "Milo weighed 11.7 lb on Nov 24. That's 0.5 lb more than on Sep 30." ("less than", "The same as on …"; one weight only: the first sentence) |
| "Is Rocky allergic to anything?" | `allergies` | "Rocky is allergic to chicken." / "No allergies in Rocky's profile." |
| "Who is Rocky's vet?" | `vet` | "Rocky's vet is Dr. Lee at Paws & Claws, (415) 555-0142." / "No vet in Rocky's profile." |
| "Does Rocky have insurance?" | `insurance` | "Rocky is insured with Trupanion." / "No insurance in Rocky's profile." |
| "Did I give Milo his ear drops today?" | `given` | By what is checked off today: "Yes. Ear drops was checked off today at 8:12 AM." · "Not yet. Ear drops isn't checked off today." · "1 of 2 today. Ear drops still has 1 to go." |
| "Is Rocky up to date on his shots?" | `shots` | "Rocky is up to date: Rabies (due Nov 1, 2027), DHPP (due Nov 1, 2027)." · "Not quite. Rocky's Rabies & DHPP are overdue." · "I don't know Rocky's shots yet." |
| "How much did I spend on Rocky this year?" | `spent` | "You've spent $148.00 on Rocky this year." / "No expenses for Rocky this year." |
| "How old is Cleo?", "When is Cleo's birthday?" | `age` | "Cleo is 3 years old, born Feb 20, 2023." An age worked out from "he's 7": "Rocky is about 7 years old." None: "No date of birth in Cleo's profile." |
| "What's Rocky's microchip number?" | `microchip` | "Rocky's microchip number is 985 141 000 123 456." / "No microchip in Rocky's profile." |

**Two things in one question** ("Who is Milo's vet and is he allergic to anything?"): up to three topics, each answered in turn in one reply ("Milo's vet is Dr. Lee at Paws & Claws, (415) 555-0142. No allergies in Milo's profile."), with the source and the button of the first answer that has one.

**A button under the answer** (Primary, full width, above "Ask something else"): **Call** on a vet answer with a phone number; **Done** on an answer about one thing that is due today or overdue (a `task` or `given` answer): it checks the task off ("Ear drops — done" + Undo) and closes Boo.

Sources under the answer: "Source: schedule" (opens Schedule), "Source: Milo's meds", "Source: weight · Nov 24, 2026", "Source: Rocky's profile", "Source: Rocky's expenses" (open the pet's folder), "Source: Rocky's vaccines" (opens Vaccines). An answer with nothing in the records has no source. Anything else, and advice ("how much should I feed him?"), still gets "I don't have that in Milo's records yet."

Older builds of the app don't send tasks and meds and ignore the topic: the server takes both.

Checked by `evals/boo/phrases.mjs` (21 new phrases; `node scripts/boo-eval.mjs --only=phrases`).


## 54. Several things in one phrase (Dec 11, 2026; approved by Anna)

Step 2 of "smarter Boo". No new components; the Boo sheet (`BooSheet.tsx`) gets a queue.

"Rocky weighs 25 pounds and remind me to book his grooming on Friday" is two things. Boo splits the phrase into its separate things (at most three), each as a phrase of its own with the pet named, and handles them one after another, each exactly as if it had been said alone:

- a simple one (a weight, a note) is saved right away with its "Saved · Undo" toast, and Boo goes on to the next;
- one that needs a look (a reminder, a course of meds, a symptom, "which pet?") shows its usual card; when the card is finished, the next thing comes;
- an answer shows as usual with **Next** (Secondary, full width) in place of "Ask something else" while something is still waiting.

While there is a queue, a card has **"1 of 2"** (SB/Caption, `text/secondary`, centred) over the owner's words, and those words are only the part the card is about. After the last thing Boo closes. Closing the sheet, an error, or leaving for another screen (the source row of an answer) drops what was still waiting: nothing is saved without its own card or toast.

Not split, on purpose: a question, even with two topics (one reply, §53); one event or one medicine for several pets ("both got their flea drops"); a medicine with its dose and schedule; a reminder with its day and time; a symptom with its details; a red flag (handled alone).

How: the server's answer to a phrase has `parts` (`server/boo/phrase.ts`); the fields describe the first part. The app reads the other parts one by one with a call each (`understandAll` in `lib/booClient.ts`), against the records as they are after the thing before. Checked by `evals/boo/phrases.mjs` (6 new phrases; every phrase is also checked for not being split when it is one thing).

## 55. The main Boo understands a trip (Dec 11, 2026; approved by Anna)

Step 3 of "smarter Boo". No new components and no new copy.

Said to Boo anywhere (Today, the Boo button): "I'm away Dec 14 to 21. Dinner at 6pm, half a can. Bring Milo's carrier and two toys." Boo recognises a **trip**, closes its sheet and opens that pet's care sheet (Share → Pet sitter), where the same words are read straight away by "Tell Boo about the trip…" (§52): the review **"Care sheet for Milo"** with Dates away, Routine and Packing list. **Looks right** saves the ticked lines; **Not now** saves nothing and leaves the care sheet open. Back from the care sheet returns to where Boo was opened.

- Which pet: named, or the only one; otherwise Boo asks [Milo] [Cleo] as for anything else. Several pets named: the care sheet opens for all of them and the review comes for each pet in turn, "Care sheet for Milo", then "Care sheet for Cleo" (since the hole-closing pass of Dec 11; at first only the first pet's was filled in).
- A trip is one thing: it is never split into several (§54). "Remind me to pack Rocky's bed on Friday" is a reminder, not a trip.
- How: a `trip` kind in `server/boo/phrase.ts`; the Boo sheet navigates to `/share?set=sitter&pet=…` with the words in the navigation state, and `CareSheetBoo` reads them once (`start`). Checked by 5 new phrases in `evals/boo/phrases.mjs`.

## 56. A trip is kept (Dec 11, 2026)

Closing holes found in the Dec 11 review. No new components, no new copy.

- **The days away are kept.** They were only the care sheet's own state and were gone on leaving it. Now they are `settings.away` (`{ from, to }`, in the backup too): set on the care sheet (Dates away, or Boo's review), still there on coming back, for every pet's sheet.
- **After the trip the list is fresh.** When the last day away has passed, at the next start of the app the dates are cleared and every packing list loses its ticks (`afterTrip` in `lib/packing.ts`). The things stay on the list for the next trip; a thing the owner deleted stays deleted.

## 57. Boo's short memory; examples from your pets (Dec 11, 2026)

Closing holes found in the Dec 11 review. No new components.

- **Short memory.** While the Boo sheet stays open, the phrase before the new one is sent along (`before`), so a follow-up is understood: "What meds is Milo on?" → "And Cleo?"; "What's due this week for Milo?" → "What about tomorrow?"; "… up to date on his shots?" → "same for Milo". A phrase that stands on its own ignores the earlier one: no pet, number or date is carried over. Nothing is stored: closing Boo forgets it. Checked by 6 phrases with `before` in `evals/boo/phrases.mjs`.
- **Examples in Boo's menu.** With pets in the app the line under the three tiles is about them: "Try: “What’s due this week?” · “What meds is {first pet} on?”". Before the first pet it stays "Try: “Cleo weighs 950 grams” · “When is Rocky’s rabies due?”".

## 58. Boo reminds about a backup (Dec 11, 2026; copy to be checked by Anna)

Closing a hole from the Dec 11 review: the records live only on the phone, a backup file is the only copy, and nothing ever reminded of it. No new components: the Boo hint on Today.

On a calm Today (nothing up next and no "I don't know Milo's shots yet" hint), in place of the Boo card: **"Everything lives on this phone. Save a backup file, just in case?"** with **Export backup** (Primary, share icon: makes the file and opens the share sheet, as in Settings) and **Not now** (Ghost: 30 days of quiet). Shown once there are at least five records and no backup was made in the last 30 days. Export backup, here or in Settings, sets `settings.lastBackupAt`; Not now sets `settings.backupHintHiddenUntil`. On failure: "Couldn't make the backup. Try again."

## 59. PDFs print any letters (Dec 11, 2026)

Closing a hole from the Dec 11 review. The PDFs (the care sheet, the shared records) use jsPDF's built-in Helvetica, which has Western European letters only ("Zoë", "Señor", "½", "€" were always fine); a name or a note in Cyrillic, Greek, Chinese, or with an emoji, came out as garbage. Embedding fonts for every script would add megabytes, so a line with such letters is drawn by the phone onto a small canvas and placed as a picture at the same spot, size, weight and colour (`lib/pdfText.ts`, `anyLetters(doc)`); plain lines stay real, selectable text. Cutting a long line with "…" and right-aligned text work for both.

## 60. Share from where it is needed (Dec 11, 2026; copy to be checked by Anna)

The second half of the share entry points (the first: the Share with tiles in a pet's folder, §49). No new components.

- **A claim reminder.** The sheet of a "File a claim · …" reminder has **File a claim** as its main button: it opens Share for that pet on the Insurance claim record ("Which visit?"). **Done** moves to the quiet row (Done · Skip · Edit); Snooze is left out there, Edit moves the day.
- **A red flag.** Under "That sounds worth a call to your vet today." and Call: **Share emergency record** (Secondary, share icon) opens Share for that pet on the Emergency record (meds now, allergies, the last two weeks of symptoms, vet, weight), then "I'll watch {Name} — save it" as before. Only when Boo knows which pet it is about.

## 61. Quick fixes from the Dec 11 review: species and lists (copy and the Today order to be checked by Anna)

No new components.

**Species.**
- **Shots are asked about only where they are usual** (`asksAboutShots` in `lib/species.ts`: dog, cat, ferret, rabbit). A hamster, rat, guinea pig, chinchilla, hedgehog or "other" no longer gets "I don't know {Name}'s shots yet" (Today, the pet folder), and its Health card has no Vaccines row until a vaccine is filed. A vaccine can still be filed for them.
- **No Vaccine chip** in the folder of a pet that gets no vaccines (fish, birds, reptiles, frogs).
- **Reminder ideas by kind of animal** (names only, as before): ferret — Flea & tick, Heartworm, Nail trim, Clean the cage, Vet checkup · snake, frog — Clean the tank, Vet checkup · lizard, turtle — Clean the tank, Nail trim, Vet checkup · bird, parrot — Clean the cage, Nail trim, Beak trim, Vet checkup · rabbit, guinea pig, chinchilla — Clean the cage, Nail trim, Teeth check, Vet checkup · other — Nail trim, Vet checkup. Hamster, rat, hedgehog, dog, cat and fish are unchanged.
- **Routine and packing ideas:** lizard — "Feed" and "Fresh water" instead of "Feed crickets", "Fresh greens" and "Bath"; snake gains "Feed"; a ferret packs Carrier, Litter box, Litter, Hammock, Bowls, Treats. "Often on a …'s list" no longer uses "Mixed breed" or "I'm not sure" as the kind of animal.
- **Weight units.** A new turtle is offered g · oz · lb · kg and a new "other" pet lb · kg · g · oz (a turtle can be 50 g or 40 kg; "other" can be a chick or a horse). A pet that already has weights keeps its unit.
- **Age in months.** Add your pet → "I don't know the exact date": **Age in years** and **Months** side by side. The short age under three years shows the months: "1 y 6 mo".

**Lists.**
- **The doses of one med on one day are one row** in Today → Coming up and in the pet folder → Coming up (`collapseDoses` in `lib/tasks.ts`): "Ear drops · Milo · 8 AM, 8 PM". Ticking it checks the soonest dose and the row then shows the next. Everything overdue of one med is one row too. Schedule keeps every dose on its own row.
- **Cut-off lines wrap.** Meds now in the pet folder (List row `wrap`) and the breed line on a big Pet card take a second line instead of "…".
- **Today: Coming up sits right under Next up**, and Boo's card follows it, so what is due is in sight when the app opens (it was under the fold on an iPhone). Boo is still one tap away in the tab bar.

## 62. A symptom is a diary entry (Dec 11, 2026; decided by Anna, the line's copy to be checked)

Boo keeps records and isn't a vet, so it files a symptom and never weighs it. Species-specific warning signs and follow-up questions were considered and dropped: no list for 17 species is ever complete, and a warning on one symptom makes silence on another read as "it's fine".

- **One neutral question** on the Symptom review card, the same for every animal: **"Just once?"** with **Once · More than once**. The question about eating is gone (it meant nothing for a snake that eats every two weeks). The question no longer comes from the AI: it is the app's own (`SYMPTOM_QUESTION` in `lib/boo.ts`).
- **The same quiet line under every Symptom card:** "Worried? Your vet is one tap away." with **Call** (Secondary, phone icon: the pet's vet, or any vet in the app; without a vet, the line alone). It is there for a hamster and for a dog, for a sneeze and for a limp: Boo does not decide which symptom deserves it.
- **The short list of plain emergencies stays as it was** (seizure, not breathing, poison, hit by a car, heavy bleeding…): "That sounds worth a call to your vet today." It is not extended per species.
- A record made before this change keeps its eating answer on its sheet.

## 63. Talk in any language; dictation keeps what was said (Dec 12, 2026; asked by Anna, the label to be checked)

Two things Anna hit on build 27, telling Boo about a trip by voice.

- **Dictation lost what was said before a pause.** The iPhone's recogniser starts its text afresh after a pause (a finished sentence, then the next one from nothing), and the app showed only the latest piece. Now `lib/speech.ts` keeps every finished piece in front of the next one (`pieces`, `startsAfresh`), in the trip field and in Boo's Talk alike. A correction of a word is not taken for a fresh start.
- **Boo heard English only.** The recogniser hears one language at a time and cannot tell which one is spoken, so the owner picks it: **Language pick**, a round 40 chip (44 tap area) with the language's short code ("EN", "RU") next to the mic in "Tell Boo about the trip" and next to Cancel in Boo's Talk. It is a native select under the chip (as in the Picker row): a tap opens the iPhone's own list, every language in its own name ("Español", "Русский"), the phone's languages first. One entry per language (Chinese keeps its regions). The choice is kept in Settings (`speechLanguage`; English until picked) and travels in a backup. Changing it while the mic is on starts listening again in the new language and keeps what was heard. With one language or none, the chip is not shown. VoiceOver label: "Language you talk in".
- **Boo understands any language and writes in English.** One rule shared by the phrase, trip and care-notes prompts (`server/boo/language.ts`): understand the owner's language as English, write titles, details and things in US English, add nothing; names stay as they are, in Latin letters; a pet's name heard in another alphabet ("Роки") is the owner's pet with the closest name, never a new one. The same goes for typed text. The app's own texts and Boo's answers stay in English.
- **States:** plain, pressed, focus (the outline follows the circle), disabled (while Boo reads).
- **Where the voice goes:** when the phone has the chosen language on the device, the voice stays there; otherwise Apple's dictation service hears it, the way the keyboard's mic does. That was already so for English.
- **Tests:** `evals/boo/phrases.mjs` and `evals/boo/trips.mjs` have Russian, Ukrainian and Spanish cases; `english` and `like` check that what comes back is in English.
- Not done: finding the language by itself (it needs speech recognition on a server).

