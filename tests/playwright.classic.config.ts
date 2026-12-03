import { defineConfig } from '@playwright/test'
import base from './playwright.config'

// The classic edition (src/edition.ts) on its own dev server: `npm run test:classic`.
export default defineConfig({
  ...base,
  testIgnore: undefined,
  testMatch: 'classic*.spec.ts',
  use: { ...base.use, baseURL: 'http://localhost:5174' },
  projects: base.projects?.map((p) => ({ ...p, use: { ...p.use, baseURL: 'http://localhost:5174' } })),
  webServer: { command: 'npm run dev:classic', cwd: '..', url: 'http://localhost:5174', reuseExistingServer: true, timeout: 60_000 },
})
