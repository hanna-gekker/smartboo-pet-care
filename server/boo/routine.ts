// Boo turns a pet's care notes into a daily routine (Edit → Care → Daily routine → "Fill it in"): the things
// someone looking after the pet does every day, for the pet sitter's care sheet. Only what the notes say; the
// owner checks every item before it is saved. Scored on evals/boo/routines.mjs.

import { z } from 'zod'
import { ANY_LANGUAGE } from './language.ts'

export const RoutineRequest = z.object({
  notes: z.string().min(1).max(2000),
  pet: z.object({ name: z.string().max(60), species: z.string().max(30) }),
})
export type RoutineRequest = z.infer<typeof RoutineRequest>

export const Routine = z.object({
  items: z
    .array(
      z.object({
        time: z.string().nullable().describe('24-hour HH:mm, only if the notes give a clock time for it ("at 7:30", "6pm"); otherwise null'),
        title: z.string().describe('what to do, short, in the owner\'s words: "Breakfast", "Walk", "Brush teeth"'),
        detail: z.string().nullable().describe('how, from the notes: "1 cup kibble", "30 min, leash by the door"; null if the notes say nothing more'),
      }),
    )
    .describe('the things to do every day, in the order of the day; empty if the notes have none'),
})
export type Routine = z.infer<typeof Routine>

export const ROUTINE_SYSTEM = `You are Boo, the assistant in a US pet owner's records app. The owner wrote care notes for the person who looks after their pet. Pick out the things to do for the pet EVERY DAY (or several times a day), so they can go on a printed care sheet with a box to tick for each day.
${ANY_LANGUAGE}

Rules:
- Only what the notes say. Never add a task, a time, an amount or a detail that is not written there. Never give advice.
- A clock time only when the notes give one ("breakfast at 7:30" → 07:30, "dinner 6pm" → 18:00). "In the morning", "after work", "before bed" are not times: time is null, and you may keep the words in detail.
- One item per thing to do; "two walks a day" with no times is two items titled "Walk". Order them through the day.
- Leave out: medicines (the app adds them from the pet's meds list), habits and facts that are not a task ("scared of the vacuum", "loves belly rubs"), rules about what NOT to do, one-off or weekly things (a bath on Sunday, a vet visit), and contacts.
- Short titles in the owner's words. Keep the owner's amounts and words in detail.
- If there is nothing to do every day in the notes, return an empty list.`

export function routineMessage(r: RoutineRequest): string {
  return `Pet: ${r.pet.name} (${r.pet.species})\n\nCare notes:\n${r.notes}`
}
