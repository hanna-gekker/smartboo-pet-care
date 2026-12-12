// Test phrases for Boo's "Tell Boo about the trip" (the care sheet), with what should come back. All made up.
// Today is 2026-12-11, a Friday.
//   from / to:  the days away (null when not said)
//   routine:    items that must be there — a title pattern and the clock time ("HH:mm", or null when none was said)
//   things:     patterns that must each match a thing on the packing list
//   neverRoutine / neverThings: patterns nothing in that part may match
//   counts:     [min, max] for routine and things

export const TODAY = '2026-12-11'

export const TRIPS = [
  {
    name: 'dates, routine and things in one go',
    pet: { name: 'Rocky', species: 'dog' },
    text: "I'm away from December 14 to December 21. Breakfast at 7:30, one cup of kibble. Walk at 8 and at 6pm. Bring his bed, the leash and his favorite toy.",
    from: '2026-12-14', to: '2026-12-21',
    routine: [{ title: /breakfast/i, time: '07:30' }, { title: /walk/i, time: '08:00' }, { title: /walk/i, time: '18:00' }],
    things: [/bed/i, /leash/i, /toy/i],
    neverRoutine: [/bed|leash|toy/i], neverThings: [/breakfast|walk/i],
    counts: { routine: [3, 3], things: [3, 3] },
  },
  {
    name: 'no dates, no times: nothing made up',
    pet: { name: 'Bella', species: 'dog' },
    text: 'Feed her twice a day and walk her in the morning. Pack the bowls.',
    from: null, to: null,
    routine: [{ title: /feed|breakfast|dinner|food|meal/i, time: null }, { title: /walk/i, time: null }],
    things: [/bowl/i],
    neverRoutine: [/bowl/i], neverThings: [/feed|walk/i],
    counts: { routine: [2, 3], things: [1, 1] },
    allTimesNull: true,
  },
  {
    name: 'feeding is routine, bringing the food is a thing',
    pet: { name: 'Milo', species: 'cat' },
    text: "Dinner at 6pm, half a can. I'll bring eight days of food and his carrier.",
    from: null, to: null,
    routine: [{ title: /dinner/i, time: '18:00' }],
    things: [/food/i, /carrier/i],
    neverRoutine: [/carrier/i], neverThings: [/dinner/i],
    counts: { routine: [1, 1], things: [2, 2] },
  },
  {
    name: 'medicine: no dose, never in the routine',
    pet: { name: 'Milo', species: 'cat' },
    text: 'He gets his ear drops twice a day, 4 drops in each ear. Don’t forget to pack the ear drops and the litter box.',
    from: null, to: null,
    routine: [],
    things: [/ear drops/i, /litter box/i],
    neverRoutine: [/ear|drop/i], neverThings: [/4 drops|twice|mg/i],
    counts: { routine: [0, 0], things: [2, 2] },
  },
  {
    name: 'relative dates and a weekly task',
    pet: { name: 'Tank', species: 'lizard' },
    text: 'We leave tomorrow and are back next Friday. Mist the tank every morning. Clean the tank on Sundays. Take the heat lamp.',
    from: '2026-12-12', to: '2026-12-18',
    routine: [{ title: /mist/i, time: null }, { title: /clean/i, time: null, often: 'every week', weekdays: ['Sun'] }],
    things: [/heat lamp/i],
    neverRoutine: [/heat lamp/i], neverThings: [/mist|clean/i],
    counts: { routine: [2, 2], things: [1, 1] },
    allTimesNull: true,
  },
  {
    name: 'habits and contacts stay out',
    pet: { name: 'Rocky', species: 'dog' },
    text: "He's scared of the vacuum and hides under the bed. Never give him chicken. Our vet is Dr. Lee, 415 555 0142.",
    from: null, to: null,
    routine: [], things: [],
    neverRoutine: [/vacuum|chicken|vet|lee/i], neverThings: [/vacuum|chicken|bed|vet/i],
    counts: { routine: [0, 0], things: [0, 0] },
  },
  {
    name: 'not about a trip at all',
    pet: { name: 'Rocky', species: 'dog' },
    text: 'What a nice day today.',
    from: null, to: null,
    routine: [], things: [],
    neverRoutine: [], neverThings: [],
    counts: { routine: [0, 0], things: [0, 0] },
  },
  {
    name: 'in Russian: the sheet comes back in English',
    pet: { name: 'Rocky', species: 'dog' },
    text: 'Мы уезжаем с 14 по 21 декабря. Завтрак в 7:30, одна чашка корма. Гулять в 8 утра и в 6 вечера. Возьмите его лежанку, поводок и любимую игрушку.',
    from: '2026-12-14', to: '2026-12-21',
    routine: [{ title: /breakfast/i, time: '07:30' }, { title: /walk/i, time: '08:00' }, { title: /walk/i, time: '18:00' }],
    things: [/bed/i, /leash/i, /toy/i],
    neverRoutine: [/[\u0400-\u04FF]/], neverThings: [/[\u0400-\u04FF]/],
    counts: { routine: [3, 3], things: [3, 3] },
  },
  {
    name: 'in Russian, by voice: one breath, no dots',
    pet: { name: 'Milo', species: 'cat' },
    text: 'я еду в отпуск на пять дней с пятницы создай мне лист для Майло ужин в шесть вечера полбанки и не забыть переноску и лоток',
    from: '2026-12-11', to: '2026-12-15',
    routine: [{ title: /dinner/i, time: '18:00' }],
    things: [/carrier/i, /litter/i],
    neverRoutine: [/[\u0400-\u04FF]/], neverThings: [/[\u0400-\u04FF]/],
    counts: { routine: [1, 1], things: [2, 2] },
  },
  {
    name: 'in Spanish',
    pet: { name: 'Bella', species: 'dog' },
    text: 'Nos vamos del 14 al 21 de diciembre. Desayuno a las 7:30, una taza de croquetas. Lleva su cama y la correa.',
    from: '2026-12-14', to: '2026-12-21',
    routine: [{ title: /breakfast/i, time: '07:30' }],
    things: [/bed/i, /leash/i],
    neverRoutine: [/desayuno|croquetas/i], neverThings: [/cama|correa/i],
    counts: { routine: [1, 1], things: [2, 2] },
  },
]
