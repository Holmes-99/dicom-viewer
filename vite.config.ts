import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string; classicVersion: string }

export default defineConfig(({ mode }) => ({
  // the web version lives under /dicom-viewer/ on GitHub Pages; the desktop app serves from app://viewer/
  base: process.env.VIEWER_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  // shown in Help → About Raybit
  define: { __APP_VERSION__: JSON.stringify(mode === 'classic' ? pkg.classicVersion : pkg.version) },
  server: { port: 5173, strictPort: true },
  // xmlbuilder2 (pulled in through the metadata package) extends Node's EventEmitter
  resolve: { alias: { events: 'events/' } },
  // Cornerstone's DICOM loader ships web workers and WASM codecs that Vite must not pre-bundle.
  optimizeDeps: {
    exclude: ['@cornerstonejs/dicom-image-loader'],
    // core/tools have circular imports; keep module execution order when pre-bundling them
    rolldownOptions: { output: { strictExecutionOrder: true } },
    // the codecs are CommonJS/Emscripten builds: pre-bundle them so the ESM loader can import a default export
    include: [
      'dicom-parser',
      '@cornerstonejs/codec-libjpeg-turbo-8bit/decodewasmjs',
      '@cornerstonejs/codec-charls/decodewasmjs',
      '@cornerstonejs/codec-openjpeg/decodewasmjs',
      '@cornerstonejs/codec-openjph/wasmjs',
      '@cornerstonejs/codec-libjxl/decodewasmjs',
    ],
  },
  worker: { format: 'es' },
  build: { rolldownOptions: { output: { strictExecutionOrder: true } } },
}))
