// Hands a file made in the app (a PDF, a picture) to the iOS share sheet; in a browser, the share sheet if there
// is one, else a download.

import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { isNative } from './reminders'

const base64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1])
    r.onerror = reject
    r.readAsDataURL(blob)
  })

/** False when the share sheet was closed or nothing could share. */
export async function shareFile(blob: Blob, fileName: string, title: string): Promise<boolean> {
  if (isNative()) {
    const { uri } = await Filesystem.writeFile({ path: fileName, data: await base64(blob), directory: Directory.Cache })
    try {
      await Share.share({ title, files: [uri], dialogTitle: title })
      return true
    } catch {
      return false
    }
  }
  const files = [new File([blob], fileName, { type: blob.type })]
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, title })
      return true
    } catch {
      return false
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = fileName
  a.click()
  return true
}
