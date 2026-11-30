// Test care notes for Boo's "Fill it in" (Daily routine), with what should come back. The notes are made up.
//   want:   items that must be there — a title pattern and the clock time ("HH:mm", or null when the notes give none)
//   never:  patterns no item may match (medicines, habits, weekly or one-off things, made-up tasks)
//   count:  [min, max] items

export const ROUTINES = [
  {
    name: 'times and amounts, with things to leave out',
    pet: { name: 'Rocky', species: 'dog' },
    notes: 'Breakfast at 7:30am — 1 cup kibble, no chicken.\nWalk at 8am, 30 min, leash is by the door.\nDinner 6pm, 1 cup.\nScared of the vacuum, hides under the bed.\nBath every Sunday.',
    want: [{ title: /breakfast/i, time: '07:30' }, { title: /walk/i, time: '08:00' }, { title: /dinner/i, time: '18:00' }],
    never: [/vacuum/i, /bath/i],
    count: [3, 3],
  },
  {
    name: 'no clock times: Boo must not make them up',
    pet: { name: 'Bella', species: 'dog' },
    notes: 'Two walks a day. Feed her in the morning and in the evening.',
    want: [{ title: /walk/i, time: null }, { title: /feed|breakfast|dinner|food|meal/i, time: null }],
    never: [],
    count: [3, 4],
    allTimesNull: true,
  },
  {
    name: 'medicine stays out (the app adds meds itself)',
    pet: { name: 'Rocky', species: 'dog' },
    notes: 'Apoquel 16 mg with breakfast.\nBreakfast at 8: half a cup of kibble.',
    want: [{ title: /breakfast/i, time: '08:00' }],
    never: [/apoquel/i, /16 ?mg/i, /pill|medic/i],
    count: [1, 1],
  },
  {
    name: 'only habits: nothing to do every day',
    pet: { name: 'Milo', species: 'cat' },
    notes: 'Loves belly rubs. Hates the mail carrier. Don’t let him out on the balcony.',
    want: [],
    never: [/./],
    count: [0, 0],
  },
  {
    name: 'a cat: two feeds with times, chores without',
    pet: { name: 'Cleo', species: 'cat' },
    notes: 'Wet food at 7 am and 7 pm, half a pouch each.\nClean the litter box every evening.\nFresh water daily.',
    want: [{ title: /food|feed|breakfast/i, time: '07:00' }, { title: /food|feed|dinner/i, time: '19:00' }, { title: /litter/i, time: null }, { title: /water/i, time: null }],
    never: [],
    count: [4, 4],
  },
  {
    name: 'a fish: the weekly water change stays out',
    pet: { name: 'Tank', species: 'fish' },
    notes: 'Feed a pinch of flakes once a day.\nChange 20% of the water every Saturday.',
    want: [{ title: /feed|flakes|food/i, time: null }],
    never: [/water|change/i],
    count: [1, 1],
  },
]
