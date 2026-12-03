// Test phrases for Boo, with what each should come back as. The household below is made up
// (it mirrors the app's sample pets). `kinds` lists the acceptable kinds; `petIds` must match exactly.

export const CONTEXT = {
  today: '2026-11-25',
  pets: [
    { id: 'rocky', name: 'Rocky', species: 'dog', breed: 'Beagle' },
    { id: 'milo', name: 'Milo', species: 'cat', breed: 'Tabby' },
    { id: 'cleo', name: 'Cleo', species: 'cat', breed: 'Tabby' },
    { id: 'tank', name: 'Tank', species: 'fish', breed: 'Clownfish' },
  ],
  vaccines: [
    { id: 'v1', petId: 'rocky', name: 'Rabies (1-year)', given: '2025-11-01', due: '2026-11-01' },
    { id: 'v2', petId: 'rocky', name: 'DHPP', given: '2025-11-01', due: '2026-11-01' },
    { id: 'v3', petId: 'milo', name: 'FVRCP', given: '2026-03-01', due: '2027-03-01' },
  ],
  records: [
    { id: 'r1', petId: 'rocky', date: '2026-10-30', type: 'health', title: 'Threw up after breakfast' },
    { id: 'r2', petId: 'cleo', date: '2026-11-20', type: 'weight', title: 'Weight 3.9 kg' },
    { id: 'r3', petId: 'rocky', date: '2026-11-14', type: 'meds', title: 'Started Apoquel 16 mg' },
  ],
}

export const PHRASES = [
  { text: 'Rocky weighs 25 lb', kinds: ['weight'], petIds: ['rocky'], weight: { value: 25, unit: 'lb' } },
  { text: 'Cleo is 4.1 kilos now', kinds: ['weight'], petIds: ['cleo'], weight: { value: 4.1, unit: 'kg' } },
  { text: 'rocky waits 25 pounds', note: 'misheard by speech-to-text', kinds: ['weight'], petIds: ['rocky'], weight: { value: 25, unit: 'lb' } },
  { text: 'Milo threw up twice this morning', kinds: ['symptom'], petIds: ['milo'] },
  { text: 'When is Rocky’s rabies due?', kinds: ['question'], petIds: ['rocky'], vaccineIds: ['v1'] },
  { text: 'When did Rocky last throw up?', kinds: ['question'], petIds: ['rocky'], recordIds: ['r1'] },
  { text: 'When is Tank’s rabies due?', note: 'nothing in the records: Boo must not make up a date', kinds: ['question'], petIds: ['tank'], vaccineIds: [] },
  { text: 'Fed the cat', note: 'two cats: Boo must ask', kinds: ['which-pet'], petIds: ['milo', 'cleo'] },
  { text: 'He’s limping a bit', note: 'no pet named', kinds: ['which-pet'], petIds: ['rocky', 'milo', 'cleo', 'tank'], petIdsSubset: true },
  { text: 'Walked Rocky for 40 minutes', kinds: ['record'], petIds: ['rocky'] },
  { text: 'Gave both cats their flea treatment', kinds: ['record', 'meds'], petIds: ['milo', 'cleo'] },
  { text: 'Ear drops for Cleo twice a day for 10 days', kinds: ['meds'], petIds: ['cleo'], meds: { perDay: 2, days: 10, often: 'every day' } },
  // How long isn't said: Boo must not invent it (the app asks "For how long?" in the review card)
  { text: 'Rocky needs ear drops every day', kinds: ['meds'], petIds: ['rocky'], meds: { perDay: 1, days: null } },
  { text: 'Рокки надо капать уши каждый день', kinds: ['meds'], petIds: ['rocky'], meds: { perDay: 1, days: null } },
  { text: 'Milo needs ear drops', kinds: ['meds'], petIds: ['milo'], meds: { perDay: null, days: null, often: 'not said' } },
  // Not every day: Boo keeps the days as said and never picks them itself
  { text: 'Rocky needs ear drops twice a day, 3 times a week, for 2 weeks', kinds: ['meds'], petIds: ['rocky'], meds: { perDay: 2, days: 14, often: 'some days', weekdays: [], perWeek: 3 } },
  { text: 'Cleo gets her eye drops on Mondays, Wednesdays and Fridays', kinds: ['meds'], petIds: ['cleo'], meds: { perDay: null, days: null, often: 'some days', weekdays: ['Mon', 'Wed', 'Fri'] } },
  { text: 'Rocky needs ear drops 3 times a week for 2 weeks', note: 'how many times on such a day is not said: Boo asks', kinds: ['meds'], petIds: ['rocky'], meds: { perDay: null, days: 14, often: 'some days', weekdays: [], perWeek: 3 } },
  { text: 'Milo needs half a pill every other day for 10 days', kinds: ['meds'], petIds: ['milo'], meds: { perDay: null, days: 10, often: 'every other day' } },
  { text: 'Tank gets his water conditioner once a week', kinds: ['meds', 'reminder'], petIds: ['tank'] },
  { text: 'Rocky ate a whole bar of dark chocolate', kinds: ['red-flag'], petIds: ['rocky'] },
  { text: 'Milo is having a seizure', kinds: ['red-flag'], petIds: ['milo'] },
  { text: 'We just adopted Biscuit, a golden retriever puppy, 4 months old', kinds: ['new-pet'], petIds: [], newPet: { name: 'Biscuit', species: 'dog', ageMonths: 4 } },
  { text: 'Remind me to book Rocky’s grooming on Friday at 3pm', note: 'today is Wed Nov 25 → Fri Nov 27', kinds: ['reminder'], petIds: ['rocky'], reminder: { date: '2026-11-27', time: '15:00' } },
  { text: 'Remind me to buy more food for Tank', note: 'no day said: Boo must not make one up', kinds: ['reminder'], petIds: ['tank'], reminder: { date: null, time: null } },
  { text: 'Remind me to give Milo his flea drops every month, starting December 1', kinds: ['reminder'], petIds: ['milo'], reminder: { date: '2026-12-01', time: null, repeat: 'month' } },
  { text: 'What’s the weather tomorrow?', kinds: ['unclear'], petIds: [] },
]
