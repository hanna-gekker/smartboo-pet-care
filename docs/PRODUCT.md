# SmartBoo — Product

> **Just hand it to Boo.**
> SmartBoo keeps everything about your pets in one place. Hand Boo a paper from the vet or tell it what happened — Boo files it in the right pet's folder, remembers what's due and when, and pulls up the record you need in seconds.

Sources: product interviews, an ongoing survey of US pet owners, and an analysis of App Store reviews of pet apps. Current numbers live in the research notes; this file keeps the conclusions. It is the source of truth for the product.

## Problem

- Pet records are scattered: emails and PDFs from different clinics, paper, portals, memory. Finding the right one when you need it is hard.
- Due dates for vaccines, lab rechecks and insurance claims slip. These are the most annoying tasks owners mention.
- When a boarding place, groomer, new vet or emergency vet asks "can you show the shots / history?", owners can't pull it together quickly.
- Nobody wants to log every day: most respondents look up or record pet info only a few times a year or almost never, and most have never used a pet care app. Our real competitor is memory, paper and email.

## Who it's for

- Pet owners in the US on iPhone (most respondents use one).
- Most often a dog or a cat, often more than one pet. Any species is supported: small mammals, birds, reptiles — weight in grams, no irrelevant fields.
- Not now: breeders, clinics, shelters, professional sitters.

### When people open the app

1. **"I just got a paper."** Back from the vet, or a PDF landed in email. They want to put it somewhere safe. This is the install moment and the "aha" moment.
2. **"I need to show it right now."** Boarding asks for shots, a new vet asks for history. This is why people keep the app on their phone.
3. **A push from Boo.** "Rocky's rabies is due in 2 weeks." This brings people back when they've forgotten the app.
4. **"Something happened."** A symptom, a weight, a new course of meds, "when did this happen last time?". Important, but secondary.

## Main flow — the first minute

The first screen puts talking to Boo first. Most owners don't have a vet paper at hand, and talking or typing is the easiest start.

- **Tell me about your pet** — one field on Welcome. Type straight into it, or tap the mic to talk. Boo creates the pet from what it hears.
- **Snap a vet paper** — the camera button in the same field:
  1. Camera, photo library, or a PDF from Files.
  2. Boo reads it for 3–8 seconds ("Reading…").
  3. Review card: the pet (name, species, breed, date of birth — Boo creates the pet from the paper), document type, clinic, date, vaccines found with "given" and "due" dates, amount. Uncertain fields are highlighted and editable with a tap. Button: **Looks right**.
  4. "Remind you 2 weeks before each one?" → **Yes** → only now does iOS ask for notification permission.
  5. "Add a photo of Rocky?" [Take photo] [Later].
  6. Done: the pet's folder holds the paper and the vaccines; Today shows "Next: Bordetella in 5 months".
- **Add your pet** — a secondary button that opens a short step-by-step form, one question per screen (see "Add your pet" below). Papers can come later.

If a pet with the same name already exists, the review card asks **"Is this the same Rocky?"** — **Yes** / **No, a new pet**. With the same species "Yes" is already picked ("This goes into Rocky’s folder."); with a different species nothing is picked and Looks right waits for the answer. On the review card the name, species, breed, date of birth and each vaccine's Given and Due dates can be corrected. The paper itself (the photo, made smaller, or the PDF) is kept on the phone and shows in the document's record under **Vet paper**. If a paper covers several pets, Boo finds or creates each of them.

## Add your pet — step by step

One question per screen. A nav bar ("Add your pet", back), a step bar under it, the question, and at the bottom an optional "Skip", the main button and "Or just tell Boo" (opens the Boo sheet). The steps adapt to the species.

1. **"Who's joining the family?"** / "Pick one. You can add more pets later." — 17 species in a 4-column grid: dog, cat, rabbit, hamster, guinea pig, rat, chinchilla, ferret, hedgehog, bird, parrot, fish, turtle, lizard, snake, frog, other. Button "Next".
2. **"Got a photo?"** / "We’ll turn your photo into a sticker." — the species placeholder, **Take photo** (the camera), **Choose from library** (opens the photo library straight away) and **Skip**. On an iPhone with iOS 17 or later the phone itself cuts the pet out of the background (Apple Vision, on the device, nothing is sent anywhere): "Background removed. Looks good?" When the pet can be cut out, two tiles show both versions and the owner picks one: **Sticker** (the pet alone with a thin white outline) or **Photo** (the photo in a circle). If the cut-out is clipped by the photo's edge, Photo is picked first. Without a cut-out (older iOS, no pet found, the web version) the photo is used as it is. With a photo: **Next** and **Retake** (decided Nov 30; Sticker or Photo Dec 1). The same choice comes in Edit pet → Change photo and in Boo's "Add a photo of {Name}?".
3. **"What's their name?"** — the pet's photo or placeholder with an add-photo badge, "Add a photo" under it, the field "Name", then the colour swatches, labelled "Color"; the placeholder follows the chosen colour right away. "Next".
4. **"Do you know the breed?"** / "Optional. You can change it later." — a breed search ("Search breeds") and popular choices for the species (for fish: "What kind of fish?"), each list ending with "I'm not sure". Skip + "Next".
5. **"When was {Name} born?"** — "Date of birth", or "I don't know the exact date" ("If unsure, Boo asks for an approximate age instead."), which shows an optional **"Age in years"** field; the age gives an approximate birthday. "Next".
6. **"How much does {Name} weigh?"** / "Optional. Helps Boo track changes." — lb or kg for dogs, cats and other larger pets; g or oz for small mammals, birds and reptiles ("Optional. Small pets are weighed in grams."). Fish have no weight step: their flow has 5 steps and step 5 saves the pet. Skip + "Save pet".
7. **"Welcome to the pack, {Name}!"** — the pet's **pack card**, like a collectible card: the card in the pet's colour with a soft shine and sparkles; the cut-out pet pops up over its top edge (a plain photo fills the top of the card; no photo — the species drawing); a white panel with the name, species · breed (for fish: species · type) and what was filled in — "Age", "Weight" — plus "No. {N}" / "In the pack" (the pet's place in the pack); Boo waves from the card's corner. **Share card** (the card as a picture, through the iOS share sheet) and **Done**. No back button. On arrival the card rises and turns in and the pet pops up; with Reduce Motion it just fades in. The card replaces the earlier "{Name} is all set" card and the planned separate Pet passport (decided Nov 30, from the Dribbble research). Boo's "Snap the last vet paper?" hint is no longer on this screen: the Boo card on Today offers it. **Done** opens Pets, where the new pet is on top and glows once (Dec 1).

Pet avatars are one round shape everywhere (no flower frame since Dec 1): a sticker stands on its own with a thin white outline, a plain photo sits in a circle, and a pet without a photo shows a drawing of its species in its colour, the same on every screen. A new pet gets a colour that no other pet of the same species uses; when all are taken, a small initial badge tells them apart.

## Boo — how it works

Tap the round Boo button next to the tab bar → a **bottom sheet** over the current screen (not a chat, no conversation history). Three actions: 🎙️ **Talk** · 📷 **Snap a paper** · ⌨️ **Type**. The result appears right in the sheet.

Boo takes three kinds of input:

| Input | Example | What Boo does |
| --- | --- | --- |
| 📄 Document | photo of a vaccine certificate, PDF invoice | Finds the pet, vaccines, dates, meds, clinic, amount → review card → reminders |
| 🎙️ Event | "Cleo weighs 950 grams", "Rocky threw up", "Ear drops twice a day for 10 days" | Files it in the folder, creates a course of meds, asks one follow-up question for a symptom |
| ⏰ Reminder | "Remind me to book Rocky's grooming on Friday at 3" | A review card marked **Reminder**: title, Date and Time, all editable. Boo works out the day from what was said; if no day was said the Date is empty and must be filled in before Looks right |
| ❓ Question | "When is Rocky's rabies due?", "When did Rocky last throw up?", "What's due this week?", "What meds is Milo on?", "How much does Milo weigh?", "Who is Rocky's vet?" | Answers only from the records and shows the source. Since Dec 11 Boo sees the whole picture: what is due (for one pet or all of them, today, tomorrow, this week, this month), one planned thing, the meds now, the weight and how it changed, allergies, the vet (with a **Call** button), insurance, whether today's dose was given (with **Done**), whether the shots are up to date, what was spent this year, the age and birthday, the microchip number. Two things can be asked at once, and while Boo stays open a follow-up is understood ("And Cleo?", "What about tomorrow?"); closing Boo forgets it. The AI only says what was asked; the app writes the answer from its records |

### What is saved right away vs. reviewed

- 🟢 **Saved right away + "Saved · Undo" toast (5 s):** weight (the toast shows a comparison, e.g. "−30 g since last week"), marking something done, a note, a photo, feeding, a walk.
- 🟡 **Review card → Looks right:** anything extracted from a document; a new medication or course; a symptom (+ one question, "Just once?"); a new reminder or plan; a new pet.
- ❓ **Question:** nothing is saved; an answer + a link to the record.
- **Every record opens.** Tap it in a pet's History or in Schedule → Happened: a sheet with what it is, the pet and when, **What you said** (your words to Boo, word for word, "Told Boo · Oct 30, 8:41 AM"), **Boo asked** (the follow-up question and your answers, which you can change), **Details**, **From a vet paper** (opens the paper), and **Share** / **Delete** ("Deleted from Rocky’s history" + Undo).
- **Fixing mistakes** (decided Nov 29): everything is deleted right away with an Undo toast, no "Are you sure?".
  - A pet: Edit → **Delete Rocky** removes the pet with everything filed for it ("Rocky deleted" + Undo). After the last pet, Welcome shows again.
  - A course of meds: the "Started Apoquel" record has **Stop course** — the course ends and the doses not given from today on leave Schedule ("Apoquel stopped" + Undo). Deleting that record deletes the whole course with its doses.
  - A task: tap its row in Today or Schedule (the circle still checks it) → a sheet marked **Reminder** with **Delete** ("Deleted from Schedule" + Undo).
  - A record: its sheet has **Edit** → Title and Date (for a weight: the number and Date) → **Save** / **Cancel**.
  - A task can be moved: its sheet has **Edit** → Date and Time.
  - A task's sheet (decided Nov 30): **Done** on top, filled — the thing people open a task for; under it one row of quiet buttons, **Skip · Snooze · Edit**; then Delete. A done or skipped task shows only Edit and Delete. A record's sheet has Share and Edit in one row.
  - A task that isn't going to happen: **Skip** (it stays on its day, greyed, with "Skipped", and is no longer asked for; toast "Skipped" + Undo) or **Snooze** (to tomorrow: "Moved to tomorrow" + Undo). Decided Nov 29.
  - Overdue means the day has passed. A task whose time has passed today is not red yet (Next up still says "Waiting · 8 AM"), so an evening is not a wall of red.
  - A vet paper: deleting it also deletes what was filed from it (its vaccines and their reminders, its records, the courses of meds it started). Undo puts it all back.
  - A vet: a tap on the vet in Settings opens the same form as Add a vet, with **Save** and **Delete vet** ("Dr. Lee deleted" + Undo). A change or a delete applies to every pet with that vet. Call stays on its own button.
  - **Repeating reminders** (decided Nov 29): a reminder has **Repeat** — Never · Every day · Every other day · Every week · Every month · Every year (in the by-hand form, on Boo's review card, in a task's Edit). When it is checked off, or skipped, the next one is made, counted from that day, not from the planned date. Unchecking takes the next one back. Boo sets Repeat only when the phrase says how often ("every month").
  - A vaccine's **Given** and **Due** dates can be corrected on the Vaccines screen (tap the vaccine). Its reminder follows the due date.
  - Checking off a vaccine task (Done, Mark done) files the vaccine as given today, with a "Rabies given" line in History; its next due date stays empty until a new paper comes in. Unchecking takes it back.
- A symptom is a diary entry (Dec 11): Boo files it and never weighs it. One neutral question for every animal, "Just once?" with **Once** · **More than once**, and under every Symptom card the same line, "Worried? Your vet is one tap away." with **Call**. No species-specific warning signs: a warning on one symptom would make silence on another read as "it's fine".
- **A new course of meds** (decided Dec 3) can be every day, every other day (counted from its first day), every week or on some days (Mon, Wed, Fri…). Boo's card "New course of meds" asks what the phrase or paper didn't say, as chips: **How many times a day?**, **How often?**, and **Which day?** / **Which days?** for "3 times a week" or "every week". Boo never picks the days itself, and Looks right waits until all of it is known. Doses are planned only on the med's days; a course with no end gets reminders that come back on those days. Older meds without "how often" stay every day.
- If it's unclear which pet is meant, Boo doesn't guess — it asks: [Milo] [Cleo] [Both].
- **Several things at once** (Dec 11): "Rocky weighs 25 pounds and remind me to book his grooming on Friday" is two things. Boo takes them one after another, each as if it had been said alone: the weight is saved with its toast, then the reminder's card comes, marked "2 of 2". At most three; an answer in the middle has **Next**. Closing Boo drops what was still waiting.

### Voice and rules

- The owner talks or types to Boo in any language (the language to listen in is picked next to the mic); Boo keeps the records and replies in English.
- English. Short and warm: "Got it — Cleo, 950 g. That's 30 g less than last week."
- Replies as text in the sheet + a light haptic on save. Spoken replies come later.
- Never makes things up: missing data stays empty or becomes a question.
- Medications are medicines only: tablets, liquids, drops, injections, flea / tick / heartworm products. Food and prescription diets are not medications, so they get no course and no reminders (decided Nov 25).
- No diagnoses, no medication or dose advice. For red-flag signs from a fixed list: "That sounds worth a call to your vet today" + a button to call the vet.
- Boo says plainly that it isn't a vet: on the first-use screen and in Settings → About ("Boo keeps your pet's records. It isn't a vet.").
- There is always a non-AI path: manual add and edit. The Boo sheet has **Add by hand** under the three tiles → **Weight · Note · Vaccine · Reminder** → a short form: the pet (picked by the owner, never preselected when there are several), the fields of that kind, **Save** ("Saved to Rocky’s history" + Undo; a reminder: "Book grooming added to Rocky’s schedule" + Undo). A vaccine added by hand with a due date still ahead also gets its reminder. The Reminder form offers the usual kinds of care for the pet's species as chips that fill in the title (dogs and cats: Flea & tick · Heartworm · Nail trim · Bath · Grooming · Vet checkup · Teeth cleaning; small pets, birds and reptiles: Clean the cage · Nail trim · Vet checkup; fish: Change water · Clean the filter). They set the name only: how often is the owner's choice, because Boo gives no medication advice (decided Nov 30). "Add by hand" in Boo's error messages opens these forms (before the first pet: Add your pet). The same forms open in one tap from the quick-add chips — Weight · Note · Reminder · Vaccine · Expense — on Today (inside the Boo card, under an "Add by hand" caption, so telling Boo and adding by hand are one block; Nov 30) and in a pet's folder (compact, under the Attention card so an overdue card is the first thing after the header, with that pet already picked; Nov 30). The chips wrap onto a second line, so all five are in sight — so there is always something to do without a vet paper at hand (decided Nov 29).

### When something goes wrong

Same sheet as a Boo answer: what you gave Boo (a small thumbnail of the paper, or "…" for voice), Boo's reply, and two buttons. Every case offers a way that doesn't need the AI.

| Case | Boo says | Buttons |
|---|---|---|
| Photo too blurry | "This photo is a bit blurry, so I can't read it well. Try again in good light?" | Retake photo · Choose another |
| Not a vet paper | "I couldn't find pet records on this one. Is it a vet paper?" | Try another · Add by hand |
| Camera access off | "Camera access is off. You can turn it on in Settings, or pick a photo instead." | Open Settings (the app's iOS settings) · Choose a photo |
| Offline | "You're offline. I'll read this paper as soon as you're back online." The photo waits on the phone and is read when the connection is back. | Got it · Add by hand |
| Didn't catch that (voice) | "Sorry, I didn't catch that. Want to try again?" | Talk again · Type instead |
| Microphone access off | "Microphone access is off. You can turn it on in Settings, or type instead." | Open Settings (the app's iOS settings) · Type instead |
| Boo's daily limit is used up | "That's all I can read today. I'll be back tomorrow — or add it by hand." | Add by hand · Got it |
| Boo's server didn't answer | "Something went wrong on my side. Try again in a minute?" | Try again · Add by hand |

## Screens in the first version

Tab bar: a floating capsule with **Today · Papers · Pets**, and **Boo** to the right of it (decided Nov 30: the two reasons people keep the app are "put the paper somewhere safe" and "show it right now", so papers get a tab; Schedule, which is rarely opened on its own, moved under Today). Boo carries a small accent "+" badge: this is where things are added. The Pets screen is titled "Pets", like its tab ("Your pack" is the block on Today) — decided Nov 30. Settings: icon in the top-right corner of Today.

1. **Welcome** — Boo on a calm glow; a white card "Everything about your pets, in one place." / "Just hand it to Boo."; one field "Tell me about your pet…" with camera and mic inside; a secondary "Add your pet"; a quiet link "Try with sample pets" (fills the app with a sample household to look around; its vet papers are drawn on the phone from the sample data, so Papers, the paper view and Share have real pictures, Dec 3); at the bottom "Boo keeps your pet's records. It isn't a vet."
2. **Today** — what's due soon:
   - header: the logo, then a calendar button (opens Schedule) and Settings; the red "overdue" dot sits on the Today tab;
   - **Next up** — the single most urgent item with actions [Done] / [Book vet];
   - **Coming up** — the next few items (vaccines, med courses, lab rechecks, insurance deadlines), overdue on top, with "See schedule"; daily chores only if the owner set them up. At most four are listed (decided Nov 30), what is still to do. Ticking one off checks it and crosses it out in place for about a second, then the row folds away into one line under the list, "3 done today" (the number nudges), which opens the checked rows; it counts everything ticked off today, an overdue one too (Nov 30). An overdue row says how late: "Milo · 5 days late"; the dose or amount follows on that second line ("Milo · 5 days late · Revolution Plus · 1 tube"), so the title is never cut short; The doses of one med on one day are one row ("Ear drops · Milo · 8 AM, 8 PM"), here and in the pet folder (Dec 11);
   - Boo card with a text field, mic and camera, right under Coming up (Dec 11: what is due is in sight when the app opens);
   - **Your pack** — a row per pet: the pet's avatar, the name, under it the last thing filed for the pet with when ("3 weeks ago · Vet visit"), and on the right what comes next ("Rabies Dec 3", "2 overdue", "All good"). The Pets list shows the same "last" line. Decided Nov 29: the first screen answers "how are my pets?" even when nothing is due;
   - a pet's birthday (a real date of birth, not one worked out from an age): on the day a Boo card on top, "Rocky turns 8 today"; in the week before, a quiet row "Rocky’s birthday · turns 8 in 4 days";
   - Boo reacts to good news (decided Nov 29): the Boo button in the tab bar hops and looks happy for a moment when something was saved or checked off (not on a delete, skip or stop); with Reduce Motion he only changes his face. When everything for today is checked off, the "All good." card shows a happy Boo in place of the check. No guilt, no streaks;
   - empty day: "All good. Next: Bordetella in 5 months." + one Boo hint about a gap ("I don't know Milo's shots yet. Snap his last vet paper?"); "Not now" hides it for a week.
3. **Papers** — the shelf of vet papers for every pet: a caption ("5 papers"), the title, a camera button (Snap a vet paper); chips **All pets** and each pet with papers; a two-column grid of tiles, newest first — the paper's picture (or, for a PDF or a paper from before originals were kept, a small sheet with the icon for its kind: a syringe for a vaccine certificate, a bag for an invoice, a stethoscope for a visit summary, a pulse for lab results, a pill for a prescription, a file for anything else), its title and "Rocky · May 6"; a tap opens the paper's record with the paper itself, Share and Delete. Under the grid: **Share records**. Empty: Boo, "Just hand it to Boo." and Snap a vet paper.
3a. **Schedule** — opens from Today (the calendar button in the header, and "See schedule"); Back returns to Today, and the Today tab stays selected. A calendar on top and the selected day below:
   - Week / Month switch; Week is a strip of day tiles, Month a compact 7-column grid: short tiles with a dot under the date instead of photos (accent when something is planned, rose when something is overdue), so the selected day's list shows under the calendar (decided Nov 30). A tile shows the date and up to two pet photos of that day (or one photo and "+N"); today has the date in a blue circle;
   - the selected day's title, e.g. "Wednesday, Nov 4", with a **Today** link when another day is selected and a **+** that adds a reminder on that day;
   - **To do** ("{done} of {total} done"): that day's tasks, overdue first, in rose, saying how late ("{Pet} · 12 PM · 2 days late"), then the rest of the day in time order — a done task stays at its time, checked and crossed out, so the day reads as a timeline (decided Nov 30). Tapping a task's circle checks it in place; tap again to undo. On today, above To do, **Overdue** ({count}): what is still not done from earlier days ("Milo · 5 days late"); ticking one off says "Flea drops — done" with Undo, as it then goes back to its own day;
   - **Happened**: what was logged that day (weight, a symptom, a note…), e.g. "Cleo weighs 950 g" · "9:20 AM · 30 g less than last week";
   - past days work the same — the answer to "did anyone give the pill yesterday?";
   - an empty day: one card with Boo, "All good." and "Next: {next item}.", e.g. "Next: Change water for Tank tomorrow."
4. **Boo (bottom sheet)** — Talk / Snap / Type → toast, review card, or answer.
5. **Pet folder** — regrouped Dec 1 so facts and actions are apart, in short groups, in order of urgency. From top to bottom:
   - **header**: the avatar, name, and one line of facts (species · breed · age · weight); **Edit** sits in the nav bar. Tapping the photo opens the pet's **Pack card** to look at or share again (Share card / Done; Nov 30);
   - the **Attention** card while a vaccine is overdue ([Book vet] [Mark done]), then the compact quick-add chips with this pet already picked;
   - **Share with** — a swipeable row of tiles: **Boarding · Pet sitter · New vet · Insurance · Emergency**. A tile opens Share for this pet with that record already picked (see Share);
   - **Coming up** — everything still to do for this pet (reminders, vaccines, meds), overdue first, then by date; the first five, with "See schedule" for the rest. The circle ticks a task off, the row opens it. A repeating task says so in its line ("Dec 15 · Every month"), here, on Today and in Schedule (Dec 1);
   - **Health** — Vaccines (hidden for species that don't need them) · **Meds now** (the name and dose, plus the days when it isn't every day: "Ear drops twice a day · Mon, Wed, Fri"; a tap opens History on Meds) · Weight (sparkline) · Allergies. A new pet that gets vaccines shows Boo's "I don’t know {Name}’s shots yet. Snap the last vet paper?" here instead;
   - **Care** — **Care notes** (free text by the owner: food, walks, habits; the first line, or "Add") and **Routine** (how many things, or "Add"). Both go into the Pet sitter care sheet;
   - **Vet and insurance** (only when there is one of them) — Vet (Call), Insurance (with a claim to file: "File a claim · file by {date}", which opens the claim pack), **Spent this year**;
   - **History** — one timeline by date with filters All · Health · Meds · Vaccines · Weight · Documents · Expenses, plus search; documents sit in the timeline on the visit date, and records extracted from a document link back to it.
   - **Expenses** (decided Nov 30): what was spent on the pet. The total on an invoice Boo read is kept as a number (filed once, with the first pet on the paper; never split), and an expense can be added by hand (**+ Expense**: Title, Amount, Date). **Spent this year** is the sum for the calendar year; a tap opens History on the **Expenses** filter. US dollars only: an amount in another currency stays as the text Boo read. An amount can be corrected in the record's Edit. Expenses don't go into shared records.
   - **Routine** (Care → Routine, and on the care sheet; called "Daily routine" before Dec 2): what the sitter does, each item a time (optional), "What", "Details", **how often** (Every day · Every other day, from a "Next time" day · Every week · Some days, with the weekdays) and an optional photo ("feed like this"). Items are grouped by how often. Tap one to change or delete it in a sheet, **Add to routine** for a new one; chips offer ideas for the pet's species. Older items without "how often" stay Every day. With care notes and no routine yet, Boo offers: "I can fill this in from Rocky’s care notes. You’ll check it first." [Fill it in] [Not now] → (the one-time AI consent if it wasn't given) → a sheet "From Rocky’s care notes" / "Untick anything that isn’t right." with a box on each thing Boo found → **Add {N}** / Not now → "Added 2 to Rocky’s routine". Boo takes only the everyday things the notes say: no made-up times ("in the morning" stays without a time), no medicines (they come from the meds list), no habits, weekly or one-off things; nothing found → "No everyday things in Rocky’s care notes yet." (decided Nov 30).
   - The profile is edited in **Edit**, in three cards: **About** (name, species, breed, date of birth, microchip), **Health** (vet, insurance, allergies — "Separate with commas") and **Care** (care notes, a four-line field; the iPhone keyboard's dictation works in it).
5a. **Pets** (the tab) — pet cards instead of plain rows (Dec 1): a sticker stands whole on the card's top edge, a plain photo fills part of the card, a pet without a photo shows its species drawing on its colour; each card shows what's next ("Next up", honey when overdue). The layout follows the count: 1 pet → one big card and an "Add a pet" row; 2–3 → big cards; 4 or more → compact rows. Newest first.
6. **Share** — from the sheet of a "File a claim" reminder (**File a claim** opens the claim record) and from Boo's red-flag answer (**Share emergency record**), both since Dec 11; from a **Share with** tile in the pet folder (that pet and that record are already picked, so steps 1 and 2 are skipped and Back from the first screen returns to the folder; Dec 1), from Vaccines → Share (the Boarding & groomer record), via Boo ("send Rocky's shots to the boarding"), or from **Share records** under the Papers grid:
   1. pick a set: 🏨 Boarding & groomer (vaccines, vet, owner contacts) · 🐾 Pet sitter — a **care sheet** to print and tick off (care sheet 2.0, Figma "Pet sitter · care sheet 2.0", design and copy approved Dec 2). One screen that is both the instruction and its editor, shown straight away (no dates step): the pet; **Add dates away** (optional: From / To, up to 28 days; kept until the trip is over, then cleared together with the packing list's ticks; with dates a day strip under each card, a box on the days it is due and a dash on the others, plus a **While you’re away** group for anything else due on those days); the **Packing list** (Dec 11): what to hand over with the pet, for the owner to tick off while packing. The app puts in what the folder already has — "Food" when the routine has a feeding ("Food · 8 days" with dates), each med from Meds now, "Vaccine papers" when a vaccine's paper is kept — each with where it came from ("From routine", "From meds", "From papers"); the owner adds their own (**Add an item**, or an idea for the species under "Often in a dog’s bag"), ticks things off ("2 of 7 packed") and can delete any of them; **Tell Boo about the trip…** (Dec 11): the owner types or says it all in one go ("We’re away Dec 14 to 21. Dinner at 6, half a can. Bring his carrier.") and Boo sorts it into the dates away, the routine and the packing list; a review "Care sheet for {Name}" with a box per line ("Untick anything that isn’t right.") → **Looks right** saves the ticked lines, **Not now** saves nothing. Boo adds only what was said, never a dose or a medicine into the routine; the same words said to Boo anywhere else ("I'm away Dec 14 to 21, bring Milo's carrier") open this care sheet with the review ready (Dec 11); the **Routine** grouped by how often (Every day · Every other day · Every week · Some days), edited in place (tap a card or an idea → a sheet with What, Details, How often, Time / Next time, weekdays, Photo, Delete, Save), with ideas for the species as chips; **Meds now** ("Mon, Wed, Fri · 8 AM, 8 PM", the dose without repeating how often; a tap opens the pet folder on its Meds history and Back returns to the same care sheet); **Good to know** (an allergy pill "No chicken" and the care notes; without care notes, "Add care notes"); **If something’s wrong** (the vets, including the ones added in Settings, and the owner, each one tap to call); **Share PDF**. The PDF is US Letter, a page per pet (and per week with dates): the same groups with row photos, a when column, boxes only on the days things are due, Good to know, If something’s wrong, and lines for **Notes from the sitter**; a pet with a packing list gets one more page, **"Rocky’s things"**, with a box for **Got it** and one for **Back** (a dash for food and meds, which get used up) · 🩺 New vet (everything) · 🚨 Emergency (current meds, allergies, symptoms from the last 2 weeks, vet, weight);
   2. pick one or more pets;
   - **Insurance claim** (decided Nov 30) — a fifth set, "Invoice, visit records, policy". After the pets: **"Which visit?"**, a list of the pets' invoices (with none: Boo, "Not here yet. Snap it." and Snap a vet paper). The preview starts with **"What insurers usually ask for"**: *Itemized invoice* and *Records from this visit*, each "Included" or what to do ("Not here yet. Snap it." / "Ask your vet for the visit notes, then snap them."), then "First claim? Your insurer may ask for the last 12 months of records." and "Deadlines differ. Check your policy." The record: the pet, its insurance and policy number, the visit (date, clinic, amount); the kept papers from that day follow as pages (PDF papers as files). The list is what several large US insurers have in common (Trupanion, Lemonade, reviews by Bankrate and Money); the app does not check that an invoice is itemized or paid, and names no deadline.
   - After Boo reads an **Invoice** for a pet that has insurance: "Remind you to file a claim with Trupanion?" — Yes sets a reminder "File a claim · Invoice $148.00" a week from now; Not now sets none.
   3. PDF preview → the iOS share sheet. The papers themselves go with it (decided Nov 30): Boarding & groomer gets the papers the current vaccines came from (the proof they ask for), New vet gets every kept paper, Emergency none. A paper kept as a photo becomes a page of the PDF under its title; one kept as a PDF is sent along as its own file. The preview lists them under **Vet papers**. Only papers read since the app started keeping originals have a file.

### Settings · Account (Dec 18)

An account is optional: SmartBoo works without one. In Settings, under the profile, **Account**:

- Signed out: a row **"Sign in"** / "Keep your records if you lose this phone" → **Sign in**: Boo, "Sign in, and I’ll keep a copy of your records safe."; **Email**; **"Email me a code"**; a note "SmartBoo works without an account too." No password.
- **Check your email**: "We sent a 6-digit code to {email}." · **Code** · **Continue** · "Send a new code" ("New code sent"). After the code: "Signed in", and the Account screen opens.
- Signed in: the row shows "Signed in as" {email} → **Account**: **Sign out** ("Signed out"; "Signing out keeps your records on this phone.") and **Delete account**, asked once more in a sheet: "This deletes your account. Your records stay on this phone. This can’t be undone." [Delete account] [Cancel] → "Account deleted".
- When something goes wrong (under the field): "That doesn’t look like an email address." · "That code didn’t work. Check it, or send a new one." · "Too many tries. Wait a few minutes, then try again." · "You’re offline. Try again when you’re back online." · "Something went wrong on my side. Try again in a minute?" · "Please sign in again."
- Not built yet: the copy of the records itself (signing in keeps nothing yet, so this is not for a public build before it ships), "Welcome back" on a new phone, and Sign in with Apple.

### Settings · Backup (Nov 30)

There is no account or server copy yet, so this file is the only way to keep the records when the phone is lost.
- **A reminder from Boo** (Dec 11): on a calm Today, once there are a few records and no backup in the last 30 days, Boo says "Everything lives on this phone. Save a backup file, just in case?" — **Export backup** / **Not now** (30 days of quiet).
- **Export backup** — "Everything in one file": all pets, records, tasks, settings and the kept vet papers in one JSON file (`SmartBoo backup YYYY-MM-DD.json`) through the share sheet (Files, AirDrop, Mail…). On failure: "Couldn’t make the backup. Try again."
- **Restore from a backup** — "Replaces what’s on this phone": pick the file → a sheet "This replaces everything on this phone with the backup from {date}: {N} pet(s)." [Restore] [Cancel] → "Restored {N} pet(s)" with Undo. A file that isn't a SmartBoo backup: "That file isn’t a SmartBoo backup."
- The phone keeps its own anonymous Boo id and AI consent; a backup never carries the Boo id. A backup made by the app always reads back (checked by `scripts/check-backup.mjs` in `npm run lint`).

## Not now

- Household sharing, "who did it", double-dose protection — not built yet.
- Accounts — being built (decided Dec 17): optional sign-in with Apple or a code by email, a copy of the records on the server, and account deletion in the app. Until it ships, a backup to a file is in Settings.
- Expiring share links for boarding (need a backend) — PDF only for now.
- Terrarium and aquarium logs as a separate "habitat", water parameters.
- Spoken replies from Boo.
- Widget, Siri, Apple Watch, forwarding emails to Boo.
- Lab comparison, supplies, weekly reports, memorial mode. (Expenses and the insurance claim pack are in the app since Nov 30.)
- Never: diagnoses or an AI vet, pet "translators", a cap on the number of pets, paid export of your own data.
- Android is not a focus.

## Native features

Without these the app would be a website; here they are the core of the flows:

- **Camera and photos** — snap a paper (Snap a vet paper) and the pet.
- **File picker** — PDFs from Files and email.
- **Local notifications** — reminders for vaccines, meds, lab rechecks, insurance deadlines.
- **iOS share sheet** — send a PDF to boarding or a vet.
- **Microphone and on-device speech recognition** — Talk.
- **Haptics** — confirm a save.
- **Phone call** — call the vet from the folder and from a warning.
- Later: "Share → SmartBoo" from Mail and Files (share extension).

Permission texts (iOS asks once, the first time; approved Nov 25):

| Access | Text |
|---|---|
| Camera | SmartBoo uses the camera so you can snap vet papers and photos of your pets. |
| Photos | SmartBoo opens your photos so you can add vet papers and pet photos. |
| Microphone | SmartBoo uses the microphone so you can tell Boo things by voice. |
| Speech recognition | SmartBoo turns what you say into text so Boo can file it. |

Notifications use the standard iOS prompt (no text of ours).

## Data

- **Everything lives on the phone**, with no account and no sign-in. Storage goes through a single module, so a copy on a server can be added behind it. Accounts are being built (see Not now): optional; WorkOS keeps the email address and the sessions, and our server on Cloudflare will keep the records of people who sign in, once the copy ships.
- **What we store:** pets (profile), records (type, data, time, source phrase or source document), tasks and reminders (repeat counted from the actual completion date), documents (original photo/PDF), vaccines, medications and courses, weight.
- **Only Boo needs a server:** one server function (Cloudflare Pages Functions) parses documents and phrases with Claude (Anthropic API). The AI key never lives in the app. Per-device rate limit and a spending cap. Documents and phrases are not kept on the server after parsing.
- No audio is stored — text only.
- Risk: deleting the app deletes the data. Until there is a server copy, Settings → Backup (a file) is the way to keep the records.

## Success metric

**≥ 60% of new users save their first paper or pet and get at least one reminder in their first session.** That is the "aha" moment.

Secondary: ≥ 80% of review cards are confirmed with "Looks right" without edits — Boo's accuracy.

How we measure before there is a backend: usability tests + an anonymous event counter in Boo's server function (no personal data). Details at the architecture step.

## App Store and privacy

What the app needs so Apple approves it and people trust it:

- **Not a website in a wrapper.** The core flows use the phone: camera, Files, on-device storage, local notifications, speech, share sheet, haptics (see Native features).
- **AI consent before the first send.** The first time Boo is about to read a paper or a phrase, a one-time screen explains: "Boo sends your photo or words to an AI service to read them. Nothing is kept after that." [Continue] [Not now]. "Not now" leaves manual add and edit fully working. The choice can be changed in Settings.
- **Permissions only at the moment of use**, each with a plain reason:
  - Camera — "to snap vet papers and pet photos";
  - Photo library — "to pick a vet paper or a pet photo";
  - Microphone and Speech recognition — "so you can tell Boo what happened";
  - Notifications — asked only after "Remind you…? → Yes".
- **Privacy policy** on a public page (with the web version), linked from Settings and App Store Connect. The App Privacy label says honestly: records stay on the phone; photos and text go to the AI service only to be read, are not stored, not linked to the person and not used for tracking.
- **Ready for review:** no placeholders or dead buttons; Boo's server is running; review notes explain how to try Boo, with a sample vet paper.
- **Path to the store:** TestFlight for internal testers needs no review (course release, Nov 25); external testers need a short beta review; the full App Store review comes when SmartBoo goes public.

## Name and bundle ID

- Name: **SmartBoo**; the assistant is **Boo**.
- Bundle ID: **`com.hannagekker.smartboo`**
- Web version (Nov 25): https://smartboo-pet-care.pages.dev — Cloudflare Pages project `smartboo-pet-care`, built from `main` on every merge (`npm run build` → `dist`).
- Registered with Apple (Nov 25): App ID on developer.apple.com (no extra capabilities) and the app in App Store Connect: https://appstoreconnect.apple.com/apps/6839450986 (iOS, English (U.S.), SKU = bundle ID).
- UI language: English (US market).

## Open questions

- A set of 10–15 real vet documents (own and friends', personal data hidden) to test Boo.
- Red-flag list to be reviewed by a vet.
- Ongoing interviews: will people bring a paper in the first minute, will they talk to Boo?
- Monetization — to be decided (early signal: subscriptions are a hard sell; consider free + one-time purchase).
