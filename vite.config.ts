import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

// The version shown in Settings → About is the iPhone app's own: "1.0.0 (5)", read from the Xcode project
const xcode = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8')
const appVersion = `${/MARKETING_VERSION = ([^;]+);/.exec(xcode)?.[1] ?? '1.0.0'} (${/CURRENT_PROJECT_VERSION = ([^;]+);/.exec(xcode)?.[1] ?? '1'})`

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(appVersion) },
  server: {
    // Boo's server function runs locally with `npm run functions` (wrangler, port 8788)
    proxy: { '/api': 'http://localhost:8788' },
  },
})
