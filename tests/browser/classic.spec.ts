import { join } from 'node:path'
import { test, expect, axe, openDemo, panel, press } from './helpers'

// The classic edition (src/edition.ts): run with `npm run test:classic`.
const SHOTS = join(import.meta.dirname, '.results', 'screens')

test.describe('classic layout', () => {
  test.beforeEach(async ({ page }) => { await openDemo(page) })

  test('C-H1 series column with patient and study, title strip, classic corners, status bar, window title', async ({ page }) => {
    const column = page.getByRole('listbox', { name: 'Series' })
    await expect(column.getByRole('group', { name: 'Patient PHANTOM DEMO' })).toBeVisible()
    await expect(column.getByText('CT: 4 series')).toBeVisible()
    // the series name sits above its picture
    const tile = column.getByRole('option').filter({ hasText: 'Axial 2.5 mm lung' })
    const [name, pic] = [await tile.getByText('Axial 2.5 mm lung').boundingBox(), await tile.locator('canvas').boundingBox()]
    expect(name!.y).toBeLessThan(pic!.y)

    await expect(page.getByText('PHANTOM DEMO (56y) - 2026-11-02 09:14 - Axial 2.5 mm lung')).toBeVisible()
    await expect(page.getByText('Im: 1/80')).toBeVisible()
    await expect(page.getByText('Se: 3', { exact: true })).toBeVisible()
    await expect(page.getByText('WL: -600 WW: 1500')).toBeVisible()
    await expect(page.getByRole('status')).toContainText('Ready')
    await expect(page).toHaveTitle('PHANTOM DEMO - 2026-11-02 09:14 - Axial 2.5 mm lung - Raybit DICOM Viewer')
    await expect(page.getByRole('button', { name: 'Full screen' })).toBeVisible()
    // the toolbar uses the classic icons, and Help shows the Raybit bunny and the icon credit
    await expect(page.getByRole('button', { name: 'Help', exact: true }).locator('img')).toHaveAttribute('src', /help/)
    await page.getByRole('button', { name: 'Help', exact: true }).click()
    await expect(page.getByText('Toolbar icons © Medixant (RadiAnt DICOM Viewer), used with permission.')).toBeVisible()
    await page.keyboard.press('Escape')
    await axe(page, 'classic viewer')
    await page.screenshot({ path: join(SHOTS, 'classic.png') })

    // scrolling still updates the classic readout
    await panel(page, 0).click()
    await press(page, 'ArrowDown')
    await expect(page.getByText('Im: 2/80')).toBeVisible()
  })

  test('C-E1 hide patient data clears the name and date everywhere, the window title too', async ({ page }) => {
    await page.getByRole('button', { name: 'Toggle annotations options' }).click()
    await page.getByRole('menuitemcheckbox', { name: 'Hide patient data' }).click()
    await expect(page.getByText(/PHANTOM DEMO/)).toHaveCount(0)
    await expect(page.getByText(/2026-11-02/)).toHaveCount(0)
    await expect(page.getByText('Axial 2.5 mm lung', { exact: true }).first()).toBeVisible()
    await expect(page).toHaveTitle('Axial 2.5 mm lung - Raybit DICOM Viewer')
  })

  test('C-E2 the × on the title strip empties the panel; a double-click on a tile fills it again', async ({ page }) => {
    await page.getByRole('button', { name: "Close this panel's series" }).click()
    await expect(panel(page, 0)).toHaveAccessibleName('Empty panel')
    await page.getByRole('listbox', { name: 'Series' }).getByRole('option').filter({ hasText: 'Coronal 4 mm' }).dblclick()
    await expect(panel(page, 0)).toHaveAccessibleName(/Coronal 4 mm, image 1 of 48/)
  })
})
