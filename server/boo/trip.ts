// Boo fills a pet sitter's care sheet from what the owner says about a trip (the care sheet → "Tell Boo about the
// trip…", COMPONENTS §52): the days away, the things the sitter does, and the things to hand over with the pet.
// Only what the owner said; they check every line before it is saved. Scored on evals/boo/trips.mjs.

import { z } from 'zod'
import { ANY_LANGUAGE } from './language.ts'

export const TripRequest = z.object({
  text: z.string().min(1).max(2000),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pet: z.object({ name: z.string().max(60), species: z.string().max(30) }),
})
export type TripRequest = z.infer<typeof TripRequest>

export const Trip = z.object({
  from: z.string().nullable().describe('the first day away, YYYY-MM-DD, only if the owner said when they leave; otherwise null'),
  to: z.string().nullable().describe('the last day away, YYYY-MM-DD, only if the owner said when they are back or for how long; otherwise null'),
  routine: z
    .array(
      z.object({
        time: z.string().nullable().describe('24-hour HH:mm, only if the owner gave a clock time ("at 7:30", "6pm"); otherwise null'),
        title: z.string().describe('what the sitter does, short, in the owner\'s words: "Breakfast", "Walk", "Brush teeth"'),
        detail: z.string().nullable().describe('how, as said: "1 cup of kibble", "30 min"; null if nothing more was said'),
        often: z.enum(['every day', 'every other day', 'every week', 'some days']).describe('how often, as said; "every day" when the owner gave no other rhythm'),
        weekdays: z.array(z.enum(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])).describe('the days of the week, only if named; otherwise empty'),
      }),
    )
    .describe('things to DO for the pet while the owner is away; empty if none were said'),
  things: z
    .array(z.object({ title: z.string().describe('one thing to hand over, short: "Bed", "Leash and harness", "Favorite toy"') }))
    .describe('things to PACK and hand over with the pet, only the ones the owner named; empty if none were said'),
})
export type Trip = z.infer<typeof Trip>

export const TRIP_SYSTEM = `You are Boo, the assistant in a US pet owner's records app. The owner is going away and tells you, by voice or by typing, what the person looking after their pet needs. Sort what they said into three parts for a care sheet: the days away, the routine (things to DO), and the packing list (things to HAND OVER).
${ANY_LANGUAGE}

Rules:
- Only what the owner said. Never add a task, a thing, a time, an amount or a date that was not said. Never give advice. If a part was not mentioned, leave it empty or null.
- Days away: work the dates out from Today. "From the 14th to the 21st" is the next such days on or after Today; "next week Monday to Friday" is the Monday to Friday of the week after Today's; "for 5 days from Friday" is that Friday and the four days after it. If only one end is said and no length, give that one and leave the other null. If nothing is said about when, both are null.
- Routine: something a person DOES, usually with a rhythm ("feed twice a day", "walk at 8", "brush her teeth every other day", "clean the litter box on Sundays"). One item per thing to do; "two walks a day" with no times is two items titled "Walk". A clock time only when one was said; "in the morning", "before bed" are not times (time is null; you may keep the words in detail). often is "every day" unless the owner said another rhythm; weekdays only when the days were named.
- Packing list: an OBJECT that goes with the pet ("bring his bed", "don't forget the leash", "I'll pack her carrier and two toys", "take the food"). One item per thing, a short noun phrase starting with a capital, without "his", "her", "the" or "my". A count stays in the title ("Two toys").
- Do not mix them up. "Feed him twice a day" is routine, not a thing. "Bring the food" or "pack 8 days of kibble" is a thing ("Food", "Kibble"), not routine. When one sentence has both ("feed a cup of kibble at 7, the bag is in the blue bin, I'll bring it"), make both: a routine item, and the thing.
- Medicines: never write a medicine into the routine and never write a dose; the app adds the pet's meds from its own records. If the owner says to bring or pack a medicine, it may be a thing by its name only ("Ear drops"), with no dose.
- Leave out: habits and facts that are not a task or a thing ("scared of the vacuum"), rules about what NOT to do, contacts and phone numbers, and anything about another pet.
- If the words are not about a trip or a pet's care at all, return nulls and empty lists.`

export function tripMessage(r: TripRequest): string {
  const weekday = new Date(`${r.today}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
  return `Today: ${r.today} (${weekday})\nPet: ${r.pet.name} (${r.pet.species})\n\nThe owner said:\n${r.text}`
}
