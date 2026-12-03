// Contact row — Figma "Care sheet 2.0 · If something's wrong" (COMPONENTS §50): a name over a phone in a list
// Card, with a Call button that opens the phone.

import { IconButton } from './IconButton'

export function ContactRow({ name, phone }: { name: string; phone?: string }) {
  return (
    <div className="flex items-center gap-12 py-12 pr-8 pl-16">
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="text-body font-medium text-text-primary">{name}</span>
        {phone && <span className="text-body-s text-text-secondary">{phone}</span>}
      </span>
      {phone && <IconButton icon="phone" label={`Call ${name}`} onClick={() => (window.location.href = `tel:${phone.replace(/[^\d+]/g, '')}`)} />}
    </div>
  )
}
