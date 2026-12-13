// /components — a check page for the components, like a component board in Figma.
// Only in development (npm run dev); the finished app doesn't include it.
//
// /components                → light and dark side by side, each an iPhone-wide frame (390)
// /components?theme=light|dark → the board itself in one theme

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { BooCharacter } from '../components/BooCharacter'
import { Button, type ButtonSize, type ButtonVariant } from '../components/Button'
import { Card } from '../components/Card'
import { Checkbox, RadioMark } from '../components/Checkbox'
import { Icon, type IconName } from '../components/Icon'
import { IconButton, type IconButtonVariant } from '../components/IconButton'
import { ListRow } from '../components/ListRow'
import { Logo } from '../components/Logo'
import { BooError } from '../components/BooError'
import { Calendar } from '../components/Calendar'
import { BOO_ERRORS, type BooErrorCase } from '../lib/booErrors'
import { ColorSwatches } from '../components/ColorSwatches'
import { DayTile } from '../components/DayTile'
import { PaperTile } from '../components/PaperTile'
import { paperIcon } from '../lib/papers'
import { SpeciesTile } from '../components/SpeciesTile'
import { Chip } from '../components/ui'
import { NextUpCard } from '../components/NextUpCard'
import { PackCard } from '../components/PackCard'
import { PetAvatar } from '../components/PetAvatar'
import { PetCard } from '../components/PetCard'
import { PetSticker } from '../components/PetSticker'
import { ActionTile } from '../components/ActionTile'
import { CarePetHeader } from '../components/CarePetHeader'
import { ContactRow } from '../components/ContactRow'
import { DatesAway } from '../components/DatesAway'
import { RoutineCard } from '../components/RoutineCard'
import { PackingItemForm } from '../components/PackingItemForm'
import { PackingList } from '../components/PackingList'
import { LanguagePick } from '../components/LanguagePick'
import { TripAskField, TripAskForm } from '../components/TripAsk'
import { TripReview } from '../components/TripReview'
import { WeekdayPicker } from '../components/WeekdayPicker'
import tankCut from '../stories/tank-cut.png?inline'
import { PhotoStyleChoice } from '../components/PhotoStyleChoice'
import rockyCut from '../stories/rocky-cut.png?inline'
import { SegmentedControl } from '../components/SegmentedControl'
import { PhotoPick } from '../components/PhotoPick'
import { PickerRow } from '../components/PickerRow'
import { Switch } from '../components/Switch'
import { StatusPill } from '../components/StatusPill'
import { AskBooInput } from '../components/AskBooInput'
import { TabBar, type Tab } from '../components/TabBar'
import { TaskRow } from '../components/TaskRow'
import { TextField } from '../components/TextField'
import { SPECIES, type Pet } from '../data/types'

const rocky: Pet = { id: 'rocky', name: 'Rocky', species: 'dog', weightUnit: 'kg', allergies: [] }
const cleo: Pet = { id: 'cleo', name: 'Cleo', species: 'cat', weightUnit: 'kg', allergies: [] }

export default function ComponentsPage() {
  const theme = new URLSearchParams(window.location.search).get('theme')
  return theme === 'light' || theme === 'dark' ? <Board theme={theme} /> : <Frames />
}

/** Two iPhone-wide frames: light and dark. */
function Frames() {
  return (
    <div className="flex min-h-dvh flex-wrap justify-center gap-24 p-16">
      {(['light', 'dark'] as const).map((t) => (
        <Frame key={t} theme={t} />
      ))}
    </div>
  )
}

function Frame({ theme }: { theme: 'light' | 'dark' }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(800)
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source === ref.current?.contentWindow && typeof e.data?.boardHeight === 'number') setHeight(e.data.boardHeight)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])
  return (
    <div className="flex flex-col gap-8">
      <p className="text-caption font-medium text-text-secondary">{theme === 'light' ? 'Light' : 'Dark'} · 390</p>
      <iframe ref={ref} title={`Components, ${theme}`} src={`/components?theme=${theme}`} width={390} height={height} className="rounded-24 ring-1 ring-surface-subtle" />
    </div>
  )
}

function Board({ theme }: { theme: 'light' | 'dark' }) {
  const root = useRef<HTMLDivElement>(null)

  // The theme is set on <html>, exactly like a manual switch in the app would do.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Tell the outer page how tall the board is, so its frame has no inner scroll.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const send = () => window.parent.postMessage({ boardHeight: el.scrollHeight }, window.location.origin)
    const observer = new ResizeObserver(send)
    observer.observe(el)
    send()
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={root} className="flex flex-col gap-32 px-16 py-24">
      <Section title="Button" note="Primary · Secondary · Ghost × Medium · Large">
        {(['primary', 'secondary', 'ghost'] as ButtonVariant[]).map((variant) => (
          <Group key={variant} label={variant}>
            {(['medium', 'large'] as ButtonSize[]).map((size) => (
              <Row key={size} label={size}>
                <Button variant={variant} size={size}>
                  Done
                </Button>
                <Button variant={variant} size={size} icon="phone">
                  Book vet
                </Button>
              </Row>
            ))}
            <Row label="pressed · focus">
              <Button variant={variant} data-state="pressed">
                Done
              </Button>
              <Button variant={variant} data-state="focus">
                Done
              </Button>
            </Row>
            <Row label="disabled · loading">
              <Button variant={variant} disabled>
                Done
              </Button>
              <Button variant={variant} loading>
                Done
              </Button>
            </Row>
          </Group>
        ))}
        <Group label="tap → loads 2 s, a second tap does nothing">
          <TapCounter />
        </Group>
      </Section>

      <Section title="Icon button" note="Primary · Secondary · Soft × 40 · 56. Tap area is 44 even for 40.">
        {(['primary', 'secondary', 'soft', 'plain'] as IconButtonVariant[]).map((variant) => (
          <Row key={variant} label={variant}>
            <IconButton variant={variant} icon="mic" label="Talk to Boo" />
            <IconButton variant={variant} icon="mic" label="Talk to Boo" size={56} />
            <IconButton variant={variant} icon="mic" label="Talk to Boo" data-state="pressed" />
            <IconButton variant={variant} icon="mic" label="Talk to Boo" data-state="focus" />
            <IconButton variant={variant} icon="mic" label="Talk to Boo" disabled />
          </Row>
        ))}
        <p className="text-caption text-text-secondary">default 40 · 56 · pressed · focus · disabled</p>
      </Section>

      <Section title="Card" note="Plain · List · Tappable">
        <Card>
          <p className="text-body font-medium">Plain</p>
          <p className="text-body-s text-text-secondary">Padding 16, radius 24</p>
        </Card>
        <Card variant="list">
          {['Rocky', 'Milo', 'Cleo'].map((name) => (
            <p key={name} className="border-b border-surface-subtle px-16 py-12 text-body last:border-0">
              {name}
            </p>
          ))}
        </Card>
        <Card onClick={() => {}}>
          <p className="text-body font-medium">Tappable</p>
          <p className="text-body-s text-text-secondary">Press it</p>
        </Card>
        <Card onClick={() => {}} data-state="pressed">
          <p className="text-body font-medium">Tappable · pressed</p>
        </Card>
        <Card onClick={() => {}} data-state="focus">
          <p className="text-body font-medium">Tappable · focus</p>
        </Card>
      </Section>

      <Section title="Form field" note="Default · Focused · Needs check · Error · Disabled">
        <TextField label="Name" defaultValue="Rocky" />
        <TextField label="Name" defaultValue="Rocky" data-state="focus" />
        <TextField label="Breed" placeholder="Labrador Retriever" hint="Hint" />
        <TextField label="Born" type="date" defaultValue="2021-03-14" needsCheck />
        <TextField label="Name" defaultValue="" error="Message" />
        <TextField label="Name" defaultValue="Rocky" disabled />
        <TextField
          label="Species"
          defaultValue="dog"
          options={[
            { value: 'dog', label: 'Dog' },
            { value: 'cat', label: 'Cat' },
          ]}
        />
      </Section>

      <Section title="Boo" note="Plush paw: idle (sway and float) · listening (pulse) · the nine poses · mini (tab bar)">
        <Row label="idle · listening">
          <BooCharacter state="idle" size={150} />
          <BooCharacter state="listening" size={150} />
        </Row>
        <Row label="poses">
          {(['wave', 'reading', 'writing', 'happy', 'oops', 'sleeping', 'bell'] as const).map((p) => (
            <BooCharacter key={p} pose={p} size={80} />
          ))}
        </Row>
        <Row label="mini · still">
          <BooCharacter look="mini" />
          <BooCharacter look="full" animated={false} size={100} />
        </Row>
      </Section>

      <Section title="Checkbox" note="Unchecked · Checked · Waiting · Pressed · Focus · Disabled. Tap area 44.">
        <CheckboxRow />
      </Section>

      <Section title="Task row" note="Default · Done · Waiting (overdue) · Pressed · Focus. Tap anywhere on the row.">
        <Card variant="list">
          <TaskRowDemo />
        </Card>
        <Group label="flush (inside Next up)">
          <Card>
            <TaskRow title="Ear drops" detail="Otomax · 4 drops" meta="Rocky · 8 AM" state="default" pet={rocky} onToggle={() => {}} flush />
          </Card>
        </Group>
      </Section>

      <Section title="Icons" note="From Figma, 1.5px line. search and more are not in Figma yet.">
        <div className="grid grid-cols-6 gap-8">
          {(['mic', 'check', 'plus', 'chevron-right', 'x', 'sun', 'sun-fill', 'paw', 'paw-fill', 'calendar', 'calendar-fill', 'home', 'thermometer', 'bag', 'heart-pulse', 'route', 'bell', 'keyboard', 'sparkle-ai', 'settings', 'camera', 'chevron-left', 'share', 'phone', 'syringe', 'pill', 'weight', 'shield-alert', 'stethoscope', 'file-text', 'image', 'arrow-up', 'user', 'alert-circle', 'search', 'more'] as IconName[]).map((n) => (
            <div key={n} className="flex flex-col items-center gap-4 rounded-16 bg-surface-card p-8 text-text-primary">
              <Icon name={n} />
              <span className="w-full truncate text-center text-caption text-text-secondary">{n}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Logo" note="Figma Logo · Horizontal">
        <Logo />
      </Section>

      <Section title="Status pill" note="Waiting · Upcoming · Done">
        <Row label="">
          <StatusPill status="waiting" label="Overdue · 3 days" />
          <StatusPill status="upcoming" label="12:00 PM" />
          <StatusPill status="done" label="Done" />
        </Row>
      </Section>

      <Section title="Next up card" note="Waiting tint · Upcoming on white · without a vet">
        <NextUpCard pet={rocky} title="Rabies & DHPP" meta="Rocky · was due Nov 1 · Dr. Lee" status={{ kind: 'waiting', label: 'Overdue · 3 days' }} onDone={() => {}} onBookVet={() => {}} />
        <NextUpCard pet={cleo} title="Ear drops" meta="Cleo · Otomax · 4 drops" status={{ kind: 'upcoming', label: '8 PM' }} onDone={() => {}} />
      </Section>

      <Section title="Ask Boo input" note="Default · field focus · mic pressed · disabled · on a white card (Welcome)">
        <div className="flex flex-col gap-12 rounded-24 bg-ai-card p-16">
          <AskBooInput placeholder="Tell Boo anything…" onType={() => {}} onSnap={() => {}} onTalk={() => {}} />
          <AskBooInput placeholder="Tell Boo anything…" onType={() => {}} onSnap={() => {}} onTalk={() => {}} data-state="focus" />
          <AskBooInput placeholder="Tell Boo anything…" onType={() => {}} onSnap={() => {}} onTalk={() => {}} data-state="pressed" />
          <AskBooInput placeholder="Tell Boo anything…" onType={() => {}} onSnap={() => {}} onTalk={() => {}} disabled />
        </div>
        <div className="rounded-24 bg-surface-card p-16">
          <AskBooInput surface="canvas" placeholder="Tell me about your pet…" onType={() => {}} onSnap={() => {}} onTalk={() => {}} />
        </div>
      </Section>

      <Section title="Boo errors" note="Photo too blurry · Couldn't read · Camera access off · Offline · Didn't catch that">
        {(Object.keys(BOO_ERRORS) as BooErrorCase[]).map((k) => {
          const e = BOO_ERRORS[k]
          return (
            <div key={k} className="rounded-24 bg-surface-card p-24 ring-1 ring-inset ring-border-card">
              <BooError input={e.input} message={e.message} primary={{ label: e.primary, onClick: () => {} }} secondary={{ label: e.secondary, onClick: () => {} }} />
            </div>
          )
        })}
      </Section>

      <Section title="Filter chip" note="Default · pressed · focus · disabled · selected · selected pressed">
        <Row label="">
          <Chip onClick={() => {}}>All</Chip>
          <Chip onClick={() => {}} data-state="pressed">All</Chip>
          <Chip onClick={() => {}} data-state="focus">All</Chip>
          <Chip onClick={() => {}} disabled>All</Chip>
          <Chip onClick={() => {}} active>All</Chip>
          <Chip onClick={() => {}} active data-state="pressed">All</Chip>
        </Row>
      </Section>

      <Section title="Colour swatch" note="Chosen · focus on the chosen one · disabled">
        <ColorSwatches label="Color" value="ocean" onChange={() => {}} />
        <ColorSwatches label="Color" value="ocean" onChange={() => {}} data-state="focus" />
        <ColorSwatches label="Color" value="ocean" onChange={() => {}} disabled />
      </Section>

      <Section title="Species tile" note="Default · pressed · focus · disabled · selected">
        <div className="grid grid-cols-5 gap-8">
          <SpeciesTile species="cat" label="Cat" color="pink" onSelect={() => {}} />
          <SpeciesTile species="cat" label="Cat" color="pink" onSelect={() => {}} data-state="pressed" />
          <SpeciesTile species="cat" label="Cat" color="pink" onSelect={() => {}} data-state="focus" />
          <SpeciesTile species="cat" label="Cat" color="pink" onSelect={() => {}} disabled />
          <SpeciesTile species="dog" label="Dog" color="ocean" onSelect={() => {}} selected />
        </div>
      </Section>

      <Section title="Day tile" note="Default · pressed · focus · today · selected · today + selected">
        <div className="grid grid-cols-6 gap-4">
          <DayTile day={2} label="Monday, November 2" pets={[rocky]} onSelect={() => {}} />
          <DayTile day={2} label="Monday, November 2" pets={[rocky]} onSelect={() => {}} data-state="pressed" />
          <DayTile day={2} label="Monday, November 2" pets={[rocky]} onSelect={() => {}} data-state="focus" />
          <DayTile day={4} label="Wednesday, November 4" today pets={[rocky, cleo, rocky]} onSelect={() => {}} />
          <DayTile day={3} label="Tuesday, November 3" selected pets={[rocky, cleo]} onSelect={() => {}} />
          <DayTile day={4} label="Wednesday, November 4" today selected pets={[rocky, cleo, rocky]} onSelect={() => {}} />
        </div>
      </Section>

      <Section title="Paper tile" note="No picture: a sheet with the kind's icon (vaccine certificate · invoice · visit summary · lab results · prescription · any other) · a PDF · with a picture · pressed · focus">
        <div className="grid grid-cols-2 gap-x-12 gap-y-16">
          {['Vaccine certificate', 'Invoice · $148.00', 'Visit summary', 'Lab results', 'Prescription', 'Spay surgery discharge'].map((title) => (
            <PaperTile key={title} title={title} meta="Rocky · May 6" icon={paperIcon(title)} onOpen={() => {}} />
          ))}
          <PaperTile title="Visit summary" meta="Cleo · Oct 12" icon={paperIcon('Visit summary')} pdf onOpen={() => {}} />
          <PaperTile title="Vaccine certificate" meta="Rocky · May 6" picture={rockyCut} onOpen={() => {}} />
          <PaperTile title="Vaccine certificate" meta="Rocky · May 6" icon="syringe" onOpen={() => {}} data-state="pressed" />
          <PaperTile title="Vaccine certificate" meta="Rocky · May 6" icon="syringe" onOpen={() => {}} data-state="focus" />
        </div>
      </Section>

      <Section title="Pet sticker" note="A pet without a photo (§51): all 17 species, 64 · the ten colours, 80 · 24 without the edge">
        <Row label="">
          {SPECIES.map((sp, i) => (
            <span key={sp} className="block size-[64px]">
              <PetSticker species={sp} color={(['cream', 'butter', 'ginger', 'cocoa', 'slate', 'charcoal', 'lavender', 'mint', 'pink', 'ocean'] as const)[i % 10]} />
            </span>
          ))}
        </Row>
        <Row label="">
          {(['cream', 'butter', 'ginger', 'cocoa', 'slate', 'charcoal', 'lavender', 'mint', 'pink', 'ocean'] as const).map((c) => (
            <span key={c} className="block size-avatar-80">
              <PetSticker species="cat" color={c} />
            </span>
          ))}
        </Row>
        <Row label="">
          {SPECIES.map((sp) => (
            <span key={sp} className="block size-icon-24">
              <PetSticker species={sp} color="butter" edge={false} />
            </span>
          ))}
        </Row>
      </Section>

      <Section title="Pet avatar" note="Round 40 · 48 · 72 outlined · 80 in each pet color, with the due dot · a sticker">
        <Row label="">
          <PetAvatar pet={rocky} size="sm" />
          <PetAvatar pet={rocky} size="md" />
          <PetAvatar pet={rocky} size="lg" outlined />
        </Row>
        <Row label="">
          {(['cream', 'butter', 'ginger', 'cocoa', 'slate', 'charcoal', 'lavender', 'mint', 'pink', 'ocean'] as const).map((c, i) => (
            <PetAvatar key={c} pet={i % 2 ? cleo : rocky} size="xl" color={c} dueSoon={i === 1} />
          ))}
        </Row>
        <Row label="">
          <PetAvatar pet={{ ...rocky, photo: rockyCut }} size="md" />
          <PetAvatar pet={{ ...rocky, photo: rockyCut }} size="xl" dueSoon />
          <PetAvatar pet={{ ...rocky, photo: rockyCut }} size="hero" />
        </Row>
      </Section>

      <Section title="Photo style choice" note="Sticker or Photo, after picking a photo · selected · pressed · focus">
        <PhotoStyleChoice sticker={rockyCut} photo="/pets/rocky.jpg" value="sticker" onChange={() => {}} />
        <PhotoStyleChoice sticker={rockyCut} photo="/pets/rocky.jpg" value="photo" onChange={() => {}} data-state="pressed" />
        <PhotoStyleChoice sticker={rockyCut} photo="/pets/rocky.jpg" value="sticker" onChange={() => {}} data-state="focus" />
      </Section>

      <Section title="Pack card" note="Cut-out pet · plain photo · no photo (Welcome to the pack)">
        <PackCard pet={{ ...rocky, photo: rockyCut }} subtitle="Dog · Beagle" stats={[{ value: '7 years', label: 'Age' }, { value: '24.6 lb', label: 'Weight' }, { value: 'No. 3', label: 'In the pack' }]} />
        <PackCard pet={{ ...rocky, photo: '/pets/rocky.jpg' }} subtitle="Dog · Beagle" stats={[{ value: 'No. 1', label: 'In the pack' }]} />
        <PackCard pet={{ ...rocky, photo: undefined }} subtitle="Dog · Beagle" stats={[{ value: 'No. 2', label: 'In the pack' }]} />
      </Section>
      <Section title="Pet card" note="Pets (§46): hero · big · compact; sticker on the ledge · photo · no photo · clipped sticker (faded side) · pressed · focus">
        <div className="flex w-full max-w-[358px] flex-col gap-16">
          <PetCard pet={{ ...rocky, photo: rockyCut }} color="ocean" size="hero" meta="Beagle · 7 y · 24 lb" nextUp={{ label: '2 overdue', overdue: true }} last={{ when: '12 days ago', what: 'Started Apoquel' }} onClick={() => {}} />
          <PetCard pet={{ ...rocky, name: 'Cleo', species: 'cat', photo: '/pets/cleo.jpg' }} color="pink" size="hero" meta="Bengal · 2 y" nextUp={{ label: 'Ear recheck Dec 3', overdue: false }} onClick={() => {}} />
          <PetCard pet={{ ...rocky, photo: rockyCut }} color="ocean" size="big" meta="Beagle · 7 y · 24 lb" nextUp={{ label: '2 overdue', overdue: true }} onClick={() => {}} />
          <PetCard pet={{ ...rocky, name: 'Cleo', species: 'cat', photo: '/pets/cleo.jpg' }} color="pink" size="big" meta="Bengal · 2 y · 9 lb" nextUp={{ label: 'Ear recheck Dec 3', overdue: false }} onClick={() => {}} />
          <PetCard pet={{ ...rocky, name: 'Bella', photo: undefined }} color="mint" size="big" meta="Golden Retriever · 4 y" nextUp={{ label: 'All good', overdue: false }} onClick={() => {}} />
          <PetCard pet={{ ...rocky, name: 'Tank', species: 'fish', photo: tankCut }} color="ocean" size="big" meta="Clownfish · 1 y" nextUp={{ label: 'All good', overdue: false }} onClick={() => {}} />
          <PetCard pet={{ ...rocky, photo: rockyCut }} color="ocean" size="compact" meta="Beagle · 7 y" nextUp={{ label: '2 overdue', overdue: true }} onClick={() => {}} />
          <PetCard pet={{ ...rocky, name: 'Cleo', species: 'cat', photo: '/pets/cleo.jpg' }} color="pink" size="compact" meta="Bengal · 2 y" nextUp={{ label: 'Ear recheck Dec 3', overdue: false }} onClick={() => {}} />
          <PetCard pet={{ ...rocky, name: 'Bella', photo: undefined }} color="mint" size="compact" meta="Golden Retriever · 4 y" nextUp={{ label: 'All good', overdue: false }} onClick={() => {}} />
          <PetCard pet={{ ...rocky, photo: rockyCut }} color="ocean" size="big" meta="Pressed" nextUp={{ label: '2 overdue', overdue: true }} onClick={() => {}} data-state="pressed" />
          <PetCard pet={{ ...rocky, name: 'Cleo', species: 'cat', photo: '/pets/cleo.jpg' }} color="pink" size="compact" meta="Focus" nextUp={{ label: 'All good', overdue: false }} onClick={() => {}} data-state="focus" />
          <Card variant="dashed" className="overflow-hidden">
            <ListRow title="Add a pet" icon="plus" iconTone="soft" trailing="chevron" onClick={() => {}} />
          </Card>
        </div>
      </Section>

      <Section title="Action tile" note="Pet folder · Share with (§49): default · pressed · focus, in a swipeable row">
        <div className="swipe-row flex w-full max-w-[358px] gap-8 py-4">
          <ActionTile icon="home" label="Boarding" onClick={() => {}} />
          <ActionTile icon="paw" label="Pet sitter" onClick={() => {}} data-state="pressed" />
          <ActionTile icon="stethoscope" label="New vet" onClick={() => {}} data-state="focus" />
          <ActionTile icon="file-text" label="Insurance" onClick={() => {}} />
          <ActionTile icon="shield-alert" label="Emergency" onClick={() => {}} />
        </div>
      </Section>

      <Section title="Packing list" note="§52: the list (packed · from the app · the owner's own) · pressed · focus · empty · the item form (new · from the app)">
        <div className="flex w-full max-w-[358px] flex-col gap-24">
          {([undefined, 'pressed', 'focus'] as const).map((st) => (
            <PackingList
              key={st ?? 'plain'}
              kind="dog"
              rows={[
                { id: 'food', title: 'Food · 8 days', from: 'From routine', packed: true },
                { id: 'papers', title: 'Vaccine papers', from: 'From papers', packed: false },
                { id: 'leash', title: 'Leash and harness', packed: false },
              ]}
              ideas={['Bowls', 'Bed', 'Treats', 'Crate']}
              onToggle={() => {}}
              onOpen={() => {}}
              onAdd={() => {}}
              data-state={st}
            />
          ))}
          <PackingList kind="cat" rows={[]} ideas={['Carrier', 'Litter box', 'Litter', 'Bowls', 'Bed']} onToggle={() => {}} onOpen={() => {}} onAdd={() => {}} />
          <PackingItemForm title="" isNew onSave={() => {}} onDelete={() => {}} />
          <PackingItemForm title="Food · 8 days" from="From routine" isNew={false} onSave={() => {}} onDelete={() => {}} />
        </div>
      </Section>
      <Section title="Language pick" note="§63: the language you talk to Boo in, next to a mic (plain · pressed · focus · disabled)">
        <div className="flex items-center gap-12">
          <LanguagePick languages={[{ value: 'en-US', label: 'English', code: 'EN' }, { value: 'es-US', label: 'Español', code: 'ES' }, { value: 'ru-RU', label: 'Русский', code: 'RU' }]} value="en-US" onChange={() => {}} />
          <LanguagePick languages={[{ value: 'en-US', label: 'English', code: 'EN' }, { value: 'es-US', label: 'Español', code: 'ES' }, { value: 'ru-RU', label: 'Русский', code: 'RU' }]} value="ru-RU" onChange={() => {}} data-state="pressed" />
          <LanguagePick languages={[{ value: 'en-US', label: 'English', code: 'EN' }, { value: 'es-US', label: 'Español', code: 'ES' }, { value: 'ru-RU', label: 'Русский', code: 'RU' }]} value="es-US" onChange={() => {}} data-state="focus" />
          <LanguagePick languages={[{ value: 'en-US', label: 'English', code: 'EN' }, { value: 'es-US', label: 'Español', code: 'ES' }, { value: 'ru-RU', label: 'Русский', code: 'RU' }]} value="en-US" onChange={() => {}} disabled />
        </div>
      </Section>
      <Section title="Tell Boo about the trip" note="§52: the field on the care sheet (plain · pressed · focus) · the form (empty · listening · reading) · the review">
        <div className="flex w-full max-w-[358px] flex-col gap-24">
          <TripAskField placeholder="Tell Boo about the trip…" onClick={() => {}} />
          <TripAskField placeholder="Tell Boo about the trip…" onClick={() => {}} data-state="pressed" />
          <TripAskField placeholder="Tell Boo about the trip…" onClick={() => {}} data-state="focus" />
          <TripAskForm label="Tell Boo about the trip" placeholder="We’re away Dec 14 to 21. Breakfast at 7:30, one cup of kibble. Bring his bed and leash." value="" onChange={() => {}} onSend={() => {}} onTalk={() => {}} />
          <TripAskForm label="Tell Boo about the trip" placeholder="" value="We leave Dec 14" onChange={() => {}} onSend={() => {}} onTalk={() => {}} listening languages={[{ value: 'en-US', label: 'English', code: 'EN' }, { value: 'es-US', label: 'Español', code: 'ES' }, { value: 'ru-RU', label: 'Русский', code: 'RU' }]} language="ru-RU" onLanguage={() => {}} />
          <TripAskForm label="Tell Boo about the trip" placeholder="" value="We leave Dec 14 and are back Dec 21." onChange={() => {}} onSend={() => {}} onTalk={() => {}} busy />
          <TripReview
            petName="Milo"
            groups={[
              { title: 'Dates away', rows: [{ key: 'stay', title: 'Mon, Dec 14 – Mon, Dec 21, 2026', keep: true }] },
              { title: 'Routine', rows: [{ key: 'r1', when: '6 PM', title: 'Dinner', detail: 'half a can', keep: true }] },
              { title: 'Packing list', rows: [{ key: 't1', title: 'Carrier', keep: true }, { key: 't2', title: 'Two toys', keep: false }] },
            ]}
            onToggle={() => {}}
            onEdit={() => {}}
            onAccept={() => {}}
            onCancel={() => {}}
          />
        </div>
      </Section>
      <Section title="Care sheet 2.0" note="§50: Routine card (plain · photo · day strip · Meds now · pressed · focus) · Dates away off · on · Weekday picker · Contact row · Care pet header">
        <div className="flex w-full max-w-[358px] flex-col gap-12">
          <CarePetHeader pet={rocky} color="ocean" meta="Dog · Beagle · 7 yrs · 24.6 lb" />
          <DatesAway onOpen={() => {}} onClear={() => {}} />
          <DatesAway range="Fri, Dec 5 – Tue, Dec 9" days={5} onOpen={() => {}} onClear={() => {}} />
          <RoutineCard when="6 PM" title="Dinner" detail="1 cup of kibble" onClick={() => {}} />
          <RoutineCard when="7:30 AM" title="Breakfast" detail="1 cup of kibble, the blue bowl" photo="/pets/rocky.jpg" onClick={() => {}} data-state="pressed" />
          <RoutineCard
            when="Sundays · 10 AM"
            title="Change the water"
            detail="Wash the bowl, fill with fresh water"
            onClick={() => {}}
            data-state="focus"
            days={['Fri', 'Sat', 'Sun', 'Mon', 'Tue'].map((d, i) => ({ label: d, name: d, on: i === 2 }))}
          />
          <RoutineCard icon="pill" when="9 AM · Every day" title="Apoquel 16 mg" detail="until Dec 19" note="Filled in from Rocky’s meds." />
          <WeekdayPicker label="Which days" multiple value={[1, 4]} onChange={() => {}} />
          <Card variant="list" className="divide-y divide-border-card overflow-hidden">
            <ContactRow name="Dr. Lee · Paws & Claws" phone="(415) 555-0142" />
            <ContactRow name="Anna (owner)" phone="(415) 555-0193" />
          </Card>
        </div>
      </Section>

      <Section title="List row" note="Leading: icon · photo · emoji · none. Trailing: chevron · action · value.">
        <Card variant="list" className="overflow-hidden">
          <ListRow icon="heart-pulse" title="Title" subtitle="Subtitle" trailing="chevron" onClick={() => {}} />
          <ListRow pet={rocky} title="Rocky" subtitle="Labrador Retriever · 7 yrs" trailing="chevron" onClick={() => {}} />
          <ListRow emoji="🩺" title="New vet" subtitle="Everything: history, vaccines, meds, documents" trailing="chevron" onClick={() => {}} />
          <ListRow icon="phone" label="Vet" title="Bayside Animal Clinic" trailing={{ label: 'Call', icon: 'phone' }} href="#" />
          <ListRow title="Microchip" value="—" />
          <ListRow icon="heart-pulse" title="Pressed" subtitle="surface/subtle" trailing="chevron" onClick={() => {}} data-state="pressed" />
          <ListRow icon="heart-pulse" title="Focus" subtitle="Ring inside the row" trailing="chevron" onClick={() => {}} data-state="focus" />
        </Card>
      </Section>

      <Section title="List row · soft icon, Picker row" note="Settings rows: soft icon · Picker row (opens the iPhone picker) · pressed · focus">
        <Card variant="list" className="overflow-hidden">
          <ListRow icon="user" iconTone="soft" title="Anna" subtitle="(415) 555-0193" trailing="chevron" onClick={() => {}} />
          <PickerRowDemo />
          <PickerRow icon="calendar" title="Daily tasks" options={[{ value: '08:00', label: '8:00 AM' }]} value="08:00" onChange={() => {}} data-state="pressed" />
          <PickerRow icon="calendar" title="Daily tasks" options={[{ value: '08:00', label: '8:00 AM' }]} value="08:00" onChange={() => {}} data-state="focus" />
        </Card>
      </Section>

      <Section title="Switch" note="Off · On (tap to switch) · Pressed · Focus · Disabled">
        <SwitchDemo />
        <Card className="flex flex-col gap-8">
          <Switch label="Pressed" checked onChange={() => {}} data-state="pressed" />
          <Switch label="Focus" checked={false} onChange={() => {}} data-state="focus" />
          <Switch label="Disabled" checked onChange={() => {}} disabled />
        </Card>
      </Section>

      <Section title="Photo pick" note="Empty · Focus (Your profile)">
        <div className="flex gap-24">
          <PhotoPick onPick={() => {}} />
          <PhotoPick onPick={() => {}} data-state="focus" />
        </div>
      </Section>

      <Section title="Segmented control" note="Week chosen · Month chosen (tap to switch) · Month pressed · Month focus">
        <SegmentedDemo />
        <SegmentedControl label="View" options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} value="week" onChange={() => {}} data-state="pressed" />
        <SegmentedControl label="View" options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} value="week" onChange={() => {}} data-state="focus" />
      </Section>

      <Section title="Calendar" note="Month of Day tiles · selected and today Nov 4 · pets of each day (tap a day)">
        <MonthDemo />
      </Section>

      <Section title="Tab bar" note="Active: Today · Schedule · Pets · none (Settings) · overdue dot on Schedule (Today active, Schedule active)">
        {(['today', 'schedule', 'pets', undefined] as (Tab | undefined)[]).map((active) => (
          <TabBar key={active ?? 'none'} active={active} onBoo={() => {}} docked={false} />
        ))}
        <TabBar active="today" overdue onBoo={() => {}} docked={false} />
        <TabBar active="papers" overdue onBoo={() => {}} docked={false} />
        <TabBar active="today" onBoo={() => {}} docked={false} data-state="pressed" />
        <TabBar active="today" onBoo={() => {}} docked={false} data-state="focus" />
      </Section>
    </div>
  )
}

function PickerRowDemo() {
  const [v, setV] = useState('14')
  return (
    <PickerRow
      icon="bell"
      title="Vaccines & rechecks"
      options={[3, 7, 14, 30].map((d) => ({ value: String(d), label: `${d} days before` }))}
      value={v}
      onChange={setV}
    />
  )
}

function SwitchDemo() {
  const [on, setOn] = useState(false)
  return (
    <Card>
      <Switch label="Let Boo read papers and phrases" hint="Sent to an AI service to be read, never kept." checked={on} onChange={setOn} />
    </Card>
  )
}

function CheckboxRow() {
  const [on, setOn] = useState(false)
  return (
    <Row label="">
      <Checkbox checked={on} label="Clean litter box" onChange={setOn} />
      <Checkbox checked label="Clean litter box" onChange={() => {}} />
      <Checkbox checked={false} tone="waiting" label="Clean litter box" onChange={() => {}} />
      <Checkbox shape="square" checked={false} label="Rocky" onChange={() => {}} />
      <Checkbox shape="square" checked label="Rocky" onChange={() => {}} />
      <Checkbox shape="square" checked label="Rocky" onChange={() => {}} data-state="focus" />
      <RadioMark checked={false} />
      <RadioMark checked />
      <Checkbox checked={false} label="Clean litter box" onChange={() => {}} data-state="pressed" />
      <Checkbox checked={false} label="Clean litter box" onChange={() => {}} data-state="focus" />
      <Checkbox checked label="Clean litter box" onChange={() => {}} disabled />
    </Row>
  )
}

function TaskRowDemo() {
  const [done, setDone] = useState(false)
  return (
    <>
      <TaskRow title="Clean litter box" meta="Cleo · 12:00 PM" state={done ? 'done' : 'default'} pet={cleo} onToggle={() => setDone((d) => !d)} />
      <TaskRow title="Clean litter box" meta="Cleo · 12:00 PM" state="done" pet={cleo} onToggle={() => {}} />
      <TaskRow title="Ear drops" detail="Otomax · 4 drops" meta="Rocky · Nov 6" state="waiting" pet={rocky} onToggle={() => {}} />
      <TaskRow title="Pressed" meta="surface/subtle" state="default" pet={cleo} onToggle={() => {}} data-state="pressed" />
      <TaskRow title="Focus" meta="Ring inside the row" state="default" pet={cleo} onToggle={() => {}} data-state="focus" />
    </>
  )
}

function SegmentedDemo() {
  const [v, setV] = useState<'week' | 'month'>('week')
  const options = [
    { value: 'week' as const, label: 'Week' },
    { value: 'month' as const, label: 'Month' },
  ]
  return (
    <>
      <SegmentedControl label="View" options={options} value={v} onChange={setV} />
      <SegmentedControl label="View" options={options} value="month" onChange={() => {}} />
    </>
  )
}

function MonthDemo() {
  const [selected, setSelected] = useState('2026-11-04')
  return (
    <Calendar
      view="month"
      anchor="2026-11-04"
      selected={selected}
      today="2026-11-04"
      petsByDay={{ '2026-11-02': [rocky], '2026-11-03': [rocky, cleo], '2026-11-04': [rocky, cleo, rocky, cleo], '2026-11-08': [cleo] }}
      countByDay={{ '2026-11-02': 1, '2026-11-03': 2, '2026-11-04': 4, '2026-11-08': 1 }}
      onSelect={setSelected}
      onPrev={() => {}}
      onNext={() => {}}
    />
  )
}

/** Checks loading: the action runs once, however fast you tap. */
function TapCounter() {
  const [count, setCount] = useState(0)
  return (
    <Row label={`ran ${count}×`}>
      <Button
        onClick={async () => {
          setCount((c) => c + 1)
          await new Promise((resolve) => setTimeout(resolve, 2000))
        }}
      >
        Save
      </Button>
    </Row>
  )
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-12">
      <div>
        <h2 className="font-display text-title font-medium">{title}</h2>
        <p className="text-body-s text-text-secondary">{note}</p>
      </div>
      {children}
    </section>
  )
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-8">
      <p className="text-caption font-medium text-text-secondary uppercase">{label}</p>
      {children}
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-8">
      {children}
      <span className="text-caption text-text-tertiary">{label}</span>
    </div>
  )
}
