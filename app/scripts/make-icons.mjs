// Renders build/icon.svg into the PNGs the app and the installers use.
//   npm run icons
// build/icon.png (1024) -> electron-builder makes the Windows .ico and the Mac .icns from it.
// electron/icon.png (256) -> the window icon (title bar, taskbar) when running unpackaged.
// public/favicon.svg -> build/icon-small.svg: the same icon without the finest lines, for the tab and the toolbar.
// The SVGs themselves come from build/icon.py:
//   python build/icon.py xray couch laser > build/icon.svg
//   python build/icon.py xray couch small > build/icon-small.svg
import { chromium } from '@playwright/test'
import { copyFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const APP = join(import.meta.dirname, '..')
const svg = readFileSync(join(APP, 'build', 'icon.svg'), 'utf8')
const browser = await chromium.launch()
try {
  for (const [size, out] of [[1024, 'build/icon.png'], [256, 'electron/icon.png']]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('width="1024" height="1024"', `width="${size}" height="${size}"`)}</body></html>`)
    await page.screenshot({ path: join(APP, out), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } })
    await page.close()
    console.log(`wrote ${out}`)
  }
  copyFileSync(join(APP, 'build', 'icon-small.svg'), join(APP, 'public', 'favicon.svg'))
  console.log('wrote public/favicon.svg')
} finally {
  await browser.close()
}
