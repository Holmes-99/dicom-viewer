import { test, expect, _electron as electron, type ElectronApplication } from '@playwright/test'
import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

// D5: a patient disc put in a drive is found and opened. Each "drive" is a folder named in VIEWER_DRIVE_ROOTS;
// putting a disc in = copying images and a DICOMDIR marker into it; taking it out = emptying it.
const APP = resolve(import.meta.dirname, '..', '..')
const DEMO = join(APP, 'dist', 'demo')
const EXE = process.env.VIEWER_EXE

const apps: ElectronApplication[] = []
test.afterEach(async () => { for (const a of apps.splice(0)) await a.close().catch(() => {}) })

async function launch(drives: string[], args: string[] = []) {
  const app = await electron.launch({
    executablePath: EXE,
    args: EXE ? args : [APP, ...args],
    env: { ...process.env, VIEWER_USER_DATA: mkdtempSync(join(tmpdir(), 'viewer-test-')), VIEWER_DRIVE_ROOTS: drives.join(process.platform === 'win32' ? ';' : ':') },
  })
  apps.push(app)
  const page = await app.firstWindow()
  const notice = page.getByRole('dialog', { name: 'Before you start' })
  await notice.getByRole('checkbox', { name: 'I understand' }).check()
  await notice.getByRole('button', { name: 'Continue' }).click()
  return { app, page }
}
/** a disc: the demo study under DICOM/, plus a root DICOMDIR (its content does not matter for detection).
 *  Copied beside the drive first and then moved in with one rename, so the app never sees a half-copied disc
 *  (a real CD appears all at once). */
function insertDisc(drive: string) {
  const staging = mkdtempSync(join(tmpdir(), 'viewer-disc-'))
  cpSync(DEMO, join(staging, 'DICOM'), { recursive: true, filter: (s) => !s.endsWith('index.json') })
  renameSync(join(staging, 'DICOM'), join(drive, 'DICOM'))
  writeFileSync(join(drive, 'DICOMDIR'), '')
  rmSync(staging, { recursive: true, force: true })
}
const emptyDrive = () => { const d = mkdtempSync(join(tmpdir(), 'viewer-drive-')); mkdirSync(d, { recursive: true }); return d }
const panel = /Axial 2\.5 mm lung, image 1 of 80/

test('D05-H1 a disc put in while the start screen shows opens by itself', async () => {
  test.setTimeout(90_000)
  const drive = emptyDrive()
  const { page } = await launch([drive])
  await expect(page.getByRole('heading', { name: 'Open a study' })).toBeVisible()
  await page.getByRole('button', { name: 'Open folder options' }).click()
  await expect(page.getByRole('menuitem', { name: 'Open disc (no disc found)' })).toBeVisible()
  await page.keyboard.press('Escape')

  insertDisc(drive)
  await expect(page.getByRole('img', { name: /image \d+ of \d+$/ }).first()).toHaveAccessibleName(panel, { timeout: 30_000 })
  await expect(page.getByRole('listbox', { name: 'Series' }).getByRole('option')).toHaveCount(4)
})

test('D05-H2 a disc already in the drive at launch opens; a second disc is offered, not forced', async () => {
  test.setTimeout(90_000)
  const first = emptyDrive()
  const second = emptyDrive()
  const third = emptyDrive()
  insertDisc(first)
  const { page } = await launch([first, second, third])
  await expect(page.getByRole('img', { name: /image \d+ of \d+$/ }).first()).toHaveAccessibleName(panel, { timeout: 30_000 })

  // while a study is open, a new disc only brings a message with an Open button
  insertDisc(second)
  const toast = page.getByRole('status').filter({ hasText: 'Disc found in' })
  await expect(toast).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('listbox', { name: 'Series' }).getByRole('option')).toHaveCount(4)
  await toast.getByRole('button', { name: 'Open disc' }).click()
  await expect(page.getByRole('img', { name: /image \d+ of \d+$/ }).first()).toHaveAccessibleName(panel, { timeout: 30_000 })

  // every disc is listed in the Open menu; one taken out disappears from it
  // (the third is never opened: Windows keeps a folder whose files were just read until their handles close)
  await menuDiscs(page, 2)
  insertDisc(third)
  await menuDiscs(page, 3)
  rmSync(join(third, 'DICOMDIR'))
  rmSync(join(third, 'DICOM'), { recursive: true })
  await menuDiscs(page, 2)
})

/** the Open menu lists `n` discs (drives are looked at every few seconds) */
async function menuDiscs(page: import('@playwright/test').Page, n: number) {
  await expect(async () => {
    await page.getByRole('button', { name: 'Open folder options' }).click()
    try {
      await expect(page.getByRole('menuitem', { name: /^Open disc in / })).toHaveCount(n, { timeout: 1000 })
    } finally {
      await page.keyboard.press('Escape')
    }
  }).toPass({ timeout: 15_000 })
}

test('D05-N1 a launch given files does not also open the disc in the drive', async () => {
  test.setTimeout(60_000)
  const drive = emptyDrive()
  insertDisc(drive)
  const { page } = await launch([drive], [join(DEMO, 's2_001.dcm')])
  await expect(page.getByRole('listbox', { name: 'Series' }).getByRole('option')).toHaveCount(1, { timeout: 30_000 })
  await page.waitForTimeout(4000)
  await expect(page.getByRole('listbox', { name: 'Series' }).getByRole('option')).toHaveCount(1)
})
