import { Capacitor, registerPlugin } from '@capacitor/core'

// Photos picked in the app (a pet, the owner) are made small and kept as text in the data file, so they are
// still there after the app restarts. A link to the picked file itself stops working once the app closes.

/** A square-ish JPEG no smaller side than `side` px, as a data URL. */
export async function shrinkPhoto(file: Blob, side = 320): Promise<string> {
  const img = await createImageBitmap(file)
  const scale = Math.min(1, side / Math.min(img.width, img.height))
  const w = Math.round(img.width * scale)
  const h = Math.round(img.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
  img.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}

/** A pet's photo: sharp enough for the 128 avatar on a 3x screen. */
export const PET_PHOTO_SIDE = 480

// --- A pet's photo, with the pet lifted off the background where the phone can do it ---

type CutoutPlugin = { cutOut: (o: { image: string }) => Promise<{ image?: string }> }
const PhotoCutout = registerPlugin<CutoutPlugin>('PhotoCutout')

/** Whether a photo is a cut-out (a PNG with a transparent background) rather than a plain photo (JPEG). */
export const isCutout = (photo?: string) => !!photo?.startsWith('data:image/png')

/** A cut-out cropped tight to the pet, centred on a transparent square with a little room around it, so the whole
 *  pet shows in a round frame. */
async function onSquare(png: string, side: number): Promise<string> {
  const img = new Image()
  img.src = png
  await img.decode()
  const box = Math.max(img.naturalWidth, img.naturalHeight) * 1.08
  const scale = Math.min(1, side / box)
  const s = Math.round(box * scale)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = s
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  // A little lower than centre: heads sit nicer under the frame's top edge
  canvas.getContext('2d')!.drawImage(img, (s - w) / 2, (s - h) * 0.6, w, h)
  return canvas.toDataURL('image/png')
}

/** A pet's photo. On the iPhone (iOS 17+) the pet is also cut out of the background (`sticker`); anywhere else, or
 *  when no pet is found in the photo, there is only the plain photo. The owner picks which one to keep. */
export async function petPhoto(file: Blob): Promise<{ plain: string; sticker?: string }> {
  const plain = await shrinkPhoto(file, PET_PHOTO_SIDE)
  if (Capacitor.isNativePlatform()) {
    try {
      const { image } = await PhotoCutout.cutOut({ image: await shrinkPhoto(file, 1200) })
      if (image) return { plain, sticker: await onSquare(image, PET_PHOTO_SIDE) }
    } catch {
      // The plain photo alone
    }
  }
  return { plain }
}
