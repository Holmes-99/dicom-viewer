# Testing

All tests use Playwright. They use only made-up images: the demo study (`npm run demo`) and test files the suite writes itself into `tests/browser/.fixtures/`. No real patient data is used.

## Browser tests

```
npx playwright install chromium
npx playwright test
```

These start the dev server and run the viewer in Chromium at 1440×900. Every test fails on a console error, and the screens it opens are scanned for accessibility problems with axe.

| file | covers |
| --- | --- |
| `f01-open.spec.ts` | opening the demo, files, ZIPs (including passwords), mixed and damaged files, long names with accents and emoji, two patients, keyboard only, the smallest window |
| `f01-codecs.spec.ts` | one file per compression type, checked by its rendered pixels |
| `f01-fuzz.spec.ts` | damaged files, generated from a fixed seed |
| `f02-adjust.spec.ts` | scrolling, window/level presets, zoom, invert, rotate and flip, cine, overlays |
| `f03-measure.spec.ts` | lengths, angles, Cobb angles, ellipses, rectangles, calibration |
| `f04-compare.spec.ts` | layouts, sync between series, reference lines, a second patient never synced |
| `f11-export.spec.ts` | JPEG, PNG and BMP export, the DICOM tag list |

Some tests save screenshots of the main screens into `docs/images/`.

## Desktop tests

```
npm run build
npm run test:desktop
```

These launch the Electron app itself.

| file | covers |
| --- | --- |
| `d01-shell.spec.ts` | the offline lock, opening files passed to the app, a second launch handing its files to the open window |
| `d03-disc.spec.ts` | Export → Prepare disc folder: the DICOMDIR, its links, and the viewer started from the disc |
| `d04-cine.spec.ts` | the cine frame rate in a real window |
| `d05-drive.spec.ts` | a patient disc put in a drive opens by itself |

`npm run test:packaged` runs the same desktop tests against the built program in `release/` (after `npm run dist`). GitHub runs it on every release build, on Windows and on Mac.

On a slow computer, run the browser tests one at a time with `npx playwright test --workers=1`.
