// The vet paper itself, kept on the phone when Boo reads it: saved under the document's file name, shown in the
// document's record (a photo), or handed to the phone's viewer (a PDF).

import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { paperFileUri, readPaperFile, savePaperFile } from '../data/store'
import { prepare } from './booClient'

const isPdf = (name: string) => name.endsWith('.pdf')

/** The file name a paper will be kept under. */
export const paperFileName = (documentId: string, file: File) => `${documentId}.${file.type === 'application/pdf' ? 'pdf' : 'jpg'}`

/** Keeps the paper (in the background; the records are already saved). */
export async function keepPaper(name: string, file: File): Promise<void> {
  try {
    const { data } = await prepare(file)
    await savePaperFile(name, data)
  } catch {
    // The records are saved; the paper just can't be shown later
  }
}

/** A photo paper as a picture to show, or undefined (a PDF, or the file isn't there). */
export async function paperPicture(name: string): Promise<string | undefined> {
  if (isPdf(name)) return undefined
  const data = await readPaperFile(name)
  return data ? `data:image/jpeg;base64,${data}` : undefined
}

export const paperIsPdf = isPdf

/** Opens a PDF paper: the iPhone's share sheet (Quick Look, Files, Mail…), or a new tab in a browser. */
export async function openPaperPdf(name: string, title: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const uri = await paperFileUri(name)
    if (uri) await Share.share({ title, url: uri, dialogTitle: title }).catch(() => {})
    return
  }
  const data = await readPaperFile(name)
  if (!data) return
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
