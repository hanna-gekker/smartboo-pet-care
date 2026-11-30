// Photo pick — Figma 18a "Your profile": a 112 circle on surface/card with a camera icon, and "Add a photo"
// under it. With a photo: the photo fills the circle and the link says "Change photo".
// The picked photo is made small (320 px JPEG) and kept as text in the data file, so it survives a restart.

import { useRef } from 'react'
import { shrinkPhoto } from '../lib/photo'
import { Icon } from './Icon'
import type { ShowState } from './showState'

type PhotoPickProps = {
  photo?: string
  onPick: (dataUrl: string) => void
  /** What VoiceOver reads, e.g. "Add a photo of you". Defaults to the link text. */
  'aria-label'?: string
  'data-state'?: ShowState
}

export function PhotoPick({ photo, onPick, 'aria-label': ariaLabel, 'data-state': state }: PhotoPickProps) {
  const input = useRef<HTMLInputElement>(null)
  const text = photo ? 'Change photo' : 'Add a photo'
  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel ?? text}
        onClick={() => input.current?.click()}
        data-state={state}
        className="press mx-auto flex flex-col items-center gap-8 rounded-24"
      >
        <span className="shadow-card flex size-[112px] items-center justify-center overflow-hidden rounded-full bg-surface-card text-accent-primary">
          {photo ? <img src={photo} alt="" className="size-full object-cover" /> : <Icon name="camera" size={24} />}
        </span>
        <span className="text-body font-medium text-accent-primary">{text}</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onPick(await shrinkPhoto(file))
        }}
      />
    </>
  )
}
