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
 *  when no pet is found in the photo, there is only the plain photo. The owner picks which one to keep.
 *  `clipped`: the pet runs out of the photo at the left, right or top, so the sticker has a hard straight side and the
 *  choice starts on Photo (COMPONENTS §46). */
export async function petPhoto(file: Blob): Promise<{ plain: string; sticker?: string; clipped?: boolean }> {
  const plain = await shrinkPhoto(file, PET_PHOTO_SIDE)
  if (Capacitor.isNativePlatform()) {
    try {
      const { image } = await PhotoCutout.cutOut({ image: await shrinkPhoto(file, 1200) })
      if (image) {
        const sticker = await onSquare(image, PET_PHOTO_SIDE)
        const { clipped } = await stickerInfo(sticker)
        return { plain, sticker, clipped: clipped.left || clipped.right || clipped.top }
      }
    } catch {
      // The plain photo alone
    }
  }
  return { plain }
}

// --- A sticker as the Pet card draws it: trimmed to the pet, with the sides where it was cut by the photo's edge ---

export type StickerInfo = {
  /** The sticker cropped tight to the pet (a PNG data URL). */
  src: string
  /** Its size in pixels, for the aspect ratio. */
  width: number
  height: number
  /** Sides where the pet was cut by the photo's edge: a long run of solid pixels along that side. */
  clipped: { left: boolean; right: boolean; top: boolean }
}

const stickerCache = new Map<string, Promise<StickerInfo>>()

/** Trims a sticker's transparent margins and finds the sides cut by the photo's edge. Works on stickers saved before
 *  Dec 1 too: it only reads the picture's own pixels. Cached per picture. */
export function stickerInfo(png: string): Promise<StickerInfo> {
  let job = stickerCache.get(png)
  if (!job) {
    job = readSticker(png)
    stickerCache.set(png, job)
  }
  return job
}

async function readSticker(png: string): Promise<StickerInfo> {
  const img = new Image()
  img.src = png
  await img.decode()
  const W = img.naturalWidth
  const H = img.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0)
  const a = ctx.getImageData(0, 0, W, H).data
  const alpha = (x: number, y: number) => a[(y * W + x) * 4 + 3]
  // The pet's box: everything more than faintly visible
  let x0 = W, y0 = H, x1 = -1, y1 = -1
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (alpha(x, y) > 24) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  if (x1 < 0) return { src: png, width: W, height: H, clipped: { left: false, right: false, top: false } }
  const w = x1 - x0 + 1
  const h = y1 - y0 + 1
  // A side cut by the photo's edge is straight and solid: count solid pixels in the outermost two lines of the box.
  // A pet that only touches its box (an ear tip, a paw) gives a short run; a cut gives a long one.
  const solid = (n: number, at: (i: number, d: number) => number) => {
    let run = 0
    for (let i = 0; i < n; i++) if (at(i, 0) > 200 || at(i, 1) > 200) run++
    return run / n
  }
  const CUT = 0.25
  const clipped = {
    left: solid(h, (i, d) => alpha(x0 + d, y0 + i)) > CUT,
    right: solid(h, (i, d) => alpha(x1 - d, y0 + i)) > CUT,
    top: solid(w, (i, d) => alpha(x0 + i, y0 + d)) > CUT,
  }
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  out.getContext('2d')!.drawImage(canvas, x0, y0, w, h, 0, 0, w, h)
  return { src: out.toDataURL('image/png'), width: w, height: h, clipped }
}
