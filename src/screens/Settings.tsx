// Settings — Figma "18 · Settings" (and "18b · Settings · Dark"): your profile, vets, reminders, appearance, about.
// "For testing" stays at the bottom until the demo.

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { BottomSheet } from '../components/BottomSheet'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { ListRow } from '../components/ListRow'
import { PickerRow } from '../components/PickerRow'
import { SegmentedControl } from '../components/SegmentedControl'
import { SectionTitle, StackScreen } from '../components/ui'
import type { AppData, Theme, Vet } from '../data/types'
import { useAccount } from '../data/useAccount'
import { useApp } from '../data/useApp'
import { useUi } from '../data/useUi'
import { makeBackup, readBackup, restoreBackup, type Backup } from '../lib/backup'
import { formatDay, toDay, today } from '../lib/dates'
import { formatPhone } from '../lib/phone'
import { shareFile } from '../lib/shareFile'
import { askPermission, checkPermission, DAILY_DEFAULT, isNative, openAppSettings, sendTestReminder, type Permission } from '../lib/reminders'

const BEFORE = [3, 7, 14, 30].map((d) => ({ value: String(d), label: `${d === 7 ? '1 week' : d === 14 ? '2 weeks' : d === 30 ? '1 month' : `${d} days`} before` }))
const DAILY = [
  { value: 'off', label: 'Off' },
  // Every hour from 6:00 AM to 9:00 PM, written as in Figma: "8:00 AM"
  ...Array.from({ length: 16 }, (_, i) => i + 6).map((h) => ({ value: `${String(h).padStart(2, '0')}:00`, label: `${h % 12 || 12}:00 ${h < 12 ? 'AM' : 'PM'}` })),
]
const petCount = (n: number) => `${n} ${n === 1 ? 'pet' : 'pets'}`
const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

export function Settings() {
  const navigate = useNavigate()
  const { pets, tasks, settings, updateSettings, loadSample, startFresh, restore, showToast } = { ...useApp(), ...useUi() }
  // What the person chose for notifications in iOS. Read again on coming back to the app (e.g. from the iPhone
  // Settings, where notifications may have been turned on).
  const [permission, setPermission] = useState<Permission>()
  useEffect(() => {
    const read = async () => setPermission(await checkPermission())
    void read()
    const onShow = () => document.visibilityState === 'visible' && void read()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [])

  // The primary vet comes from the pets' profiles; vets added here follow it
  const fromPets = [...new Map(pets.filter((p) => p.vet?.name).map((p) => [p.vet!.name, p.vet!])).values()]
  const vets: Vet[] = [...fromPets, ...(settings.vets ?? []).filter((v) => !fromPets.some((x) => x.name === v.name))]
  const owner = settings.owner
  const account = useAccount((s) => s.user)

  // Backup: export everything to one file; restore reads a file, then asks before replacing what is here
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<Backup>()
  const exportBackup = async () => {
    if (busy) return
    setBusy(true)
    try {
      await shareFile(await makeBackup(), `SmartBoo backup ${today()}.json`, 'SmartBoo backup')
      // Boo's reminder on Today counts from here (COMPONENTS §58)
      useApp.getState().updateSettings({ lastBackupAt: today() })
    } catch {
      showToast('Couldn’t make the backup. Try again.')
    } finally {
      setBusy(false)
    }
  }
  const pickBackup = async (file?: File) => {
    if (!file) return
    try {
      setPending(await readBackup(file))
    } catch {
      showToast('That file isn’t a SmartBoo backup.')
    }
  }
  const confirmRestore = async () => {
    if (!pending || busy) return
    setBusy(true)
    try {
      const previous: AppData = await restoreBackup(pending)
      const n = pending.data.pets.length
      showToast(`Restored ${petCount(n)}`, () => restore(previous))
    } catch {
      showToast('That file isn’t a SmartBoo backup.')
    } finally {
      setPending(undefined)
      setBusy(false)
    }
  }

  return (
    <StackScreen title="Settings">
      <Card variant="list" className="mt-16 overflow-hidden">
        <ListRow
          icon="user"
          iconTone="soft"
          photo={owner?.photo}
          title={owner?.name || 'Your profile'}
          subtitle={owner?.phone ? formatPhone(owner.phone) : 'Add your name and phone'}
          trailing="chevron"
          onClick={() => navigate('/settings/profile')}
        />
      </Card>

      <SectionTitle>Account</SectionTitle>
      <Card variant="list" className="overflow-hidden">
        {account ? (
          <ListRow icon="user" iconTone="accent" label="Signed in as" title={<span className="break-words">{account.email}</span>} wrap trailing="chevron" onClick={() => navigate('/settings/account')} />
        ) : (
          <ListRow icon="shield-alert" iconTone="soft" title="Sign in" subtitle="Keep your records if you lose this phone" trailing="chevron" onClick={() => navigate('/settings/sign-in')} />
        )}
      </Card>

      <SectionTitle>Vets</SectionTitle>
      <Card variant="list" className="overflow-hidden">
        {vets.map((v, i) => (
          <ListRow
            key={`${v.name}-${i}`}
            icon="stethoscope"
            iconTone={i === 0 ? 'accent' : 'soft'}
            label={i === 0 ? 'Primary vet' : undefined}
            title={v.name}
            subtitle={v.clinic}
            trailing={{ label: 'Call', icon: 'phone', href: `tel:${v.phone}` }}
            onClick={() => navigate('/settings/vet', { state: { vet: v.name } })}
          />
        ))}
        <ListRow icon="plus" iconTone="soft" title="Add a vet" subtitle="emergency or specialist" trailing="chevron" onClick={() => navigate('/settings/vet')} />
      </Card>

      <SectionTitle>Reminders</SectionTitle>
      <Card variant="list" className="overflow-hidden">
        <PickerRow
          icon="bell"
          title="Vaccines & rechecks"
          options={BEFORE}
          value={String(settings.remindDaysBefore)}
          onChange={(v) => updateSettings({ remindDaysBefore: Number(v) })}
        />
        <PickerRow icon="calendar" title="Daily tasks" options={DAILY} value={settings.dailyTime ?? DAILY_DEFAULT} onChange={(v) => updateSettings({ dailyTime: v })} />
        <ListRow
          icon="bell"
          iconTone="soft"
          title="Notifications"
          subtitle={permission === 'granted' ? 'On' : permission === 'denied' ? 'Off' : permission ? 'Not asked yet' : undefined}
          trailing={permission === 'denied' ? { label: 'Open Settings' } : 'chevron'}
          onClick={async () => {
            // Never asked: ask now. Asked before: only the iPhone Settings can change it.
            if (permission === 'prompt') setPermission(await askPermission())
            else openAppSettings()
          }}
        />
      </Card>

      <SectionTitle>Appearance</SectionTitle>
      <SegmentedControl label="Appearance" tone="quiet" options={THEMES} value={settings.theme ?? 'system'} onChange={(theme) => updateSettings({ theme })} />

      <SectionTitle>Backup</SectionTitle>
      <Card variant="list" className="overflow-hidden">
        <ListRow icon="share" iconTone="soft" title="Export backup" subtitle="Everything in one file" trailing="chevron" onClick={() => void exportBackup()} />
        <ListRow icon="file-text" iconTone="soft" title="Restore from a backup" subtitle="Replaces what’s on this phone" trailing="chevron" onClick={() => fileInput.current?.click()} />
      </Card>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          void pickBackup(e.target.files?.[0])
          // The same file can be picked again
          e.target.value = ''
        }}
      />
      <BottomSheet open={!!pending} onClose={() => setPending(undefined)} label="Restore from a backup">
        {pending && (
          <div className="flex flex-col gap-16 pb-24">
            <p className="text-body text-text-primary">
              This replaces everything on this phone with the backup from {formatDay(toDay(new Date(pending.madeAt)), { month: 'short', day: 'numeric', year: 'numeric' })}: {petCount(pending.data.pets.length)}.
            </p>
            <div className="flex flex-col gap-8">
              <Button full loading={busy} onClick={() => void confirmRestore()}>
                Restore
              </Button>
              <Button full variant="secondary" onClick={() => setPending(undefined)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </BottomSheet>

      <SectionTitle>About</SectionTitle>
      <Card variant="list" className="overflow-hidden">
        <ListRow icon="stethoscope" iconTone="soft" title="Boo keeps your pet’s records." subtitle="It isn’t a vet." />
        <ListRow icon="home" iconTone="soft" title="Privacy" subtitle="Your records stay on this phone" trailing="chevron" onClick={() => navigate('/settings/privacy')} />
        <ListRow icon="sparkle-ai" iconTone="soft" title="AI consent" subtitle={settings.booConsent ? 'On' : 'Off'} trailing="chevron" onClick={() => navigate('/settings/ai')} />
        <ListRow icon="check" iconTone="soft" title="Version" subtitle={__APP_VERSION__} />
      </Card>

      <SectionTitle>For testing</SectionTitle>
      <div className="flex flex-col gap-8">
        <Button full variant="secondary" onClick={loadSample}>
          Load sample pets
        </Button>
        <Button
          full
          variant="secondary"
          icon="bell"
          onClick={async () => {
            const p = await sendTestReminder(tasks, pets, settings)
            setPermission(p)
            showToast(p === 'granted' ? (isNative() ? 'Test reminder in 1 minute — lock the phone' : 'Reminders only show in the iPhone app') : 'Notifications are off')
          }}
        >
          Send a test reminder in 1 minute
        </Button>
        <Button
          full
          variant="secondary"
          onClick={async () => {
            await startFresh()
            navigate('/welcome', { replace: true })
          }}
          className="!text-status-waiting-text"
        >
          Start fresh (show Welcome)
        </Button>
      </div>
    </StackScreen>
  )
}
