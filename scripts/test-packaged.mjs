// `npm run test:packaged`: the desktop checks against the built program in release/ (run `npm run dist` first).
import { execSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const exe = process.platform === 'darwin'
  ? join('release', 'mac-universal', 'Raybit DICOM Viewer.app', 'Contents', 'MacOS', 'Raybit DICOM Viewer')
  : join('release', 'win-unpacked', 'Raybit.exe')
if (!existsSync(exe)) throw new Error(`${exe} not found: run npm run dist first`)
execSync('npx playwright test -c tests/playwright.desktop.config.ts', { stdio: 'inherit', env: { ...process.env, VIEWER_EXE: join(process.cwd(), exe) } })
