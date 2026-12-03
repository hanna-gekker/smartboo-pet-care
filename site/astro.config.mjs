// The marketing site (smartboo.app). It lives in site/ and shares the app's tokens, styles and components from ../src,
// so the two never drift apart. Run it with `npm run site`, build it with `npm run build:site` (→ site/dist).
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'
import { fileURLToPath } from 'node:url'

const appSrc = fileURLToPath(new URL('../src/', import.meta.url))

// In the app (plain Vite) `import boo from './boo.webp'` gives the picture's address as text. Astro gives an object
// instead, which the app's components would print as "[object Object]". For pictures imported from the app's own
// code, ask for the plain address (`?url`), so the components work here unchanged.
const appPicturesAsUrls = {
  name: 'smartboo-app-pictures-as-urls',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (!importer?.startsWith(appSrc) || !/\.(webp|png|jpe?g|svg|gif|avif)$/.test(source)) return null
    const found = await this.resolve(source, importer, { ...options, skipSelf: true })
    return found ? `${found.id}?url` : null
  },
}

export default defineConfig({
  site: 'https://smartboo.app',
  integrations: [react()],
  vite: {
    plugins: [appPicturesAsUrls, tailwindcss()],
    // The app's components and styles sit one folder up, outside the site's own root
    server: { fs: { allow: ['..'] } },
  },
})
