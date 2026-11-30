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
