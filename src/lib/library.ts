// "Choose from library" / "Photo library": on the iPhone, straight into the photo library with the system photo
// picker (PhotoLibraryPlugin in ios/App/App/PhotoCutout.swift; no permission prompt). A web file input there shows
// iOS's own menu first (Photo Library · Take Photo · Choose File), which asks the same question again.
// In a browser, the file input it is given.

import { registerPlugin } from '@capacitor/core'
import { isNative } from './reminders'

const PhotoLibrary = registerPlugin<{ pick(): Promise<{ image?: string }> }>('PhotoLibrary')

/** Calls `onPick` with the picked photo; nothing when the picker was closed. `fallback` is clicked in a browser. */
export async function openLibrary(fallback: HTMLInputElement | null, onPick: (file: File) => void): Promise<void> {
  if (!isNative()) {
    fallback?.click()
    return
  }
  try {
    const { image } = await PhotoLibrary.pick()
    if (!image) return
    const blob = await (await fetch(image)).blob()
    onPick(new File([blob], 'photo.jpg', { type: 'image/jpeg' }))
  } catch {
    // An older build without the plugin: the file input
    fallback?.click()
  }
}
