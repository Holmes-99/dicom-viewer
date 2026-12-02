# Build log

Run the desktop app with `npm run desktop` in `app/` (builds, then opens the window). `npm run app` opens it without rebuilding. `npm run dev` still runs it in a browser at http://localhost:5173 for development and the browser tests (the design system page is at `#/design`).
Demo data: `npm run demo` (in `app/`) writes a synthetic CT study (no patient data) to `app/public/demo/`. It is not committed.

| screen | date | status | missing | harder than expected |
| --- | --- | --- | --- | --- |
| shell | 2026-11-22 | done | Tauri desktop wrapper (Rust is not installed on this PC); "coming soon" toolbar buttons for later milestones | Getting Cornerstone 5.19 running under Vite 8: CommonJS codecs needed pre-bundling, and xmlbuilder2 needed an `events` polyfill. |
| S01 start | 2026-11-22 | done | recent studies list | — |
| S02 2D viewer | 2026-11-22 | partial | cine frame rate not measured; copy to clipboard and the angle tool not checked; context menu (right drag is zoom for now) | The loader's new metadata path finds no pixel data in local files, so it runs on the dicom-parser path (`useLegacyMetadataProvider`). Recheck on the next Cornerstone upgrade. Measurement styles have to be merged into the defaults, otherwise the labels disappear. |
| S03 open series | 2026-11-22 | done | sort by time or file name | — |
| S02 sync + reference lines | 2026-11-22 | done | manual sync across studies (should) | The loader only knows a slice's position after it has loaded the pixels, so sync crashed on unloaded slices. We now serve positions from the headers parsed at open time (`planeFromHeader` in `webSource.ts`). |
| S02 calibration | 2026-11-22 | done | the label reads "70.0 mm User" (the library's wording; reword later) | Cornerstone's calibration store is not wired into metadata lookups by default, and its `scale` means pixels per mm, not a ratio. Both are handled in `engine.ts` / `actions.ts`. |
| S12 DICOM tags | 2026-11-22 | done | pin/colour tags, save a raw value to a file | Tag names come from a hand-written list of about 90 common tags; any other tag shows its number. A full dictionary can come later. |
| S13 export | 2026-11-22 | partial | MP4/video, DICOM, STL (all "should"); overlay text is not burned into the image | The browser has no BMP encoder, so we write BMP ourselves. A whole series goes into a folder you pick (the File System Access API, available in WebView2). |
| F01 ZIP open | 2026-11-22 | done | — | zip.js handles AES; a wrong password asks again. |
| D1 desktop shell | 2026-11-23 | done | the 41 browser tests are not yet re-run inside the Electron window; "Open disc" drive list; DICOMDIR use; real 2000-slice CT memory test | Electron 45 no longer downloads its program on `npm install` (run `node node_modules/electron/install.js`). Chromium rewrites the command line it passes to the already-open window, so a second launch sends its file paths as data instead. |

## Vertical slice: what was checked in the browser (1440×900)

- Opened the demo study: one patient, one study, three series, 161 files indexed and sorted by slice position.
- Scrolled with the mouse wheel and the arrow keys. The overlay updated each time (image number, Z position, W/L, zoom).
- Applied the CT presets from the keyboard (lung, then mediastinum).
- Length measurement shows mm. The ellipse ROI shows area, mean, min, max and SD in HU. The lung mean read −850 HU, which matches the phantom.
- Switched to a 1×2 layout. Both panels refit. Chose a panel, opened F4, typed a filter, pressed Enter, and the series opened in that panel. Thumbnails show the panel number.
- The first-run notice blocks the app until "I understand" is ticked.
- No console errors.

## Must-haves round 2: what was checked in the browser

The demo study now also has a coronal series (series 5, 48 slices, same frame of reference), so reference lines have a crossing plane.

- **Cine.** C starts and pauses playback. The bar shows the speed slider (1–60 fps), loop or bounce, and close. Playback advanced through the series, but the test browser was hidden and throttled its timers, so the real frame rate is unmeasured.
- **Reference lines.** With axial in panel 1 and coronal in panel 2, the coronal plane is drawn on the axial image. Scrolling the coronal series 10 slices moved the line.
- **Auto sync.** With lung and mediastinum axials side by side, scrolling one moved the other to the same slice (both at Z 68.8 mm).
- **Calibration.** A 140 mm line calibrated to 70 mm reads 70.0 mm. Calibrating again on an already calibrated series also gives the right result.
- **DICOM tags (F2).** 46 tags are listed with names and VRs, and the transfer syntax is named in words. The tags match the slice on screen.
- **Rotate, flip, invert, reset.** Ctrl+R, Ctrl+H, I and Esc each change and then restore the renderer state.
- **ZIP.** A plain ZIP and an AES-256 ZIP both unpack byte for byte. A wrong password asks again, and Cancel stops with a clear message.
- **Export.** The JPEG and BMP encoders produce valid files from the live panel (1130×905). Ctrl+S opens the dialog with the name `CT_Se3`, which contains no patient data.
- After a fresh run there were no new console errors. Type check clean, lint has 0 errors.

## Known issues

- While a dialog is open, the panels behind it briefly show a different zoom (the dialog's scroll lock resizes the page). They return to normal when it closes.
- Measurement label colours are still the library's defaults (white, green when selected). The line colours use our tokens.
- Wheel scrolling moves one image per wheel event, with no acceleration. **VERIFY** against the original.
- The 390px width check is skipped: this is a desktop app with a minimum window size of 1024×768.
- **Screenshots for replica-diff are not saved yet.** The browser tool cannot write image files. `/replica-test` should capture S01–S03, S12 and S13 with Playwright into `replica/clone-screens/`.
- Panels now refit on a timer, not an animation frame. Animation frames stop while the window is hidden, which left the panels stretched after a layout change.
- The toolbar scrolls sideways when it doesn't fit (at 1024 px it was 22 px too wide). **VERIFY** how the original handles a narrow window.
- Shortcuts to check against the original: C for cine, F2 for tags, Ctrl+S for export. Also check whether auto sync starts on.

## D1 desktop shell: what was built and checked (2026-11-23)

- `app/electron/main.cjs` opens one window on `app://viewer/`, serving the built files from `dist/`. The viewer code is unchanged.
- **Offline lock:**
  - every request other than `app:`, `blob:` and `data:` is cancelled
  - a content policy limits what the page may load
  - leaving the page and opening new windows are refused
  - Chromium's background traffic is switched off
  - the spell-check dictionary download is switched off
- **The page has no Node:** sandbox on, context isolation on. It only gets `window.viewer` (`electron/preload.cjs`).
- **Files from outside** (command line, double-click later, a second launch) are listed by the main process and given random tokens. The page fetches their bytes from `app://viewer/@file/{token}` and opens them with the same data layer. Any other path or token gets 404.
- **Single instance:** a second launch hands its files to the open window and exits.
- **Checks:** `npm run test:desktop` (5 checks, `e2e-desktop/d01-shell.spec.ts`), after `npm run build`. All 5 pass: loads with no Node; network, `file://`, websockets and navigation blocked; demo opens; folder on the command line opens; second launch hands over.

## D2 packaging: what was built and checked (2026-11-23)

- `npm run dist` (in `app/`) builds into `app/release/`:
  - `DICOM Viewer-Setup-0.1.0.exe` (106 MB): a per-user installer that needs no admin rights. It adds Start menu and desktop shortcuts and links `.dcm` and `.dicom` files to the app. Uninstalling removes the settings too.
  - `DICOM Viewer-Portable-0.1.0.exe` (106 MB): runs without installing. Settings go in a `DICOM Viewer data` folder next to it, or in the temp folder when that place is read-only (a CD).
- `npm run test:packaged` runs the 5 desktop checks against the built program. **5 of 5 pass.**
- The Mac `.dmg` can only be built on a Mac. `.github/workflows/build.yml` builds Windows and Mac on GitHub's machines, runs the checks, and keeps the files as downloads of that run. It runs only when started by hand or on a version tag, and it publishes nothing. **First run (45084664960, 2026-11-23): both jobs passed.** The Mac job built a universal `DICOM Viewer-0.1.0.dmg` (download about 222 MB), and the 5 desktop checks passed on macOS. The Windows job built both exes, and the checks passed there too.
- The name "DICOM Viewer", the app id and the default Electron icon are placeholders until `/replica-brand`.
- The builds are unsigned (signing is Holmes-99's decision, see `deploy.md`). Windows shows "unknown publisher".
- Harder than expected: the NSIS installer compiler can't read paths over 260 characters, and this folder is deep on disk. `scripts/dist.mjs` builds through a temporary drive letter (`subst`) and removes it afterwards.
- `package.json`: the viewer's libraries moved to devDependencies. Vite bundles them into `dist/`, so the program ships only `dist/` and `electron/`, not `node_modules`.
- Not tried yet: running the installer on a clean Windows 10/11 PC, double-clicking a `.dcm` after install, the portable exe from a USB stick, and the dmg on a Mac.

## D3 patient disc folder: what was built and checked (2026-11-23)

- **Export images ▾ → Prepare disc folder…** (desktop app only) shows what will go on the disc and its size. It asks for an empty folder and writes:
  - `DICOM/PAT00001/STU00001/SER00001/IMG00001…`: every open image, byte for byte unchanged, under 8-character names that are safe on any disc format.
  - `DICOMDIR`: the index other viewers and PACS import read (patient → study → series → image). Names and descriptions are copied from each file with its own character set, so accents and non-Latin names stay right. Writer: `src/data/dicomdir.ts`.
  - `START HERE.txt`: how to open the images, on Windows and elsewhere.
  - On Windows, from the installed or portable version: the viewer itself in `Viewer/` plus `autorun.inf`. Started from the disc with nothing to open, the viewer finds the DICOMDIR next to it and opens the study. Windows 10/11 no longer run discs automatically, which is why the note exists.
- The result says whether it fits on a CD (700 MB), needs a DVD, or needs a USB stick. The app doesn't burn discs: Windows and macOS already can.
- Opening a folder now skips program files (`.exe`, `.dll`, `.txt`…) inside it, so a disc carrying a viewer (ours or another company's) doesn't read hundreds of MB of program files. Files picked one by one are still all tried.
- Check `e2e-desktop/d03-disc.spec.ts`:
  - makes the disc from the demo study and finds all 209 images under valid names
  - parses the DICOMDIR and follows every link from the root: 1 patient, 1 study, 4 series, 209 images, each pointing to a file that exists with the same SOP instance and class
  - refuses a folder that isn't empty
  - reopens the disc folder and gets the same 4 series
  - on the packaged build, checks the viewer was copied and starts it from the disc with nothing to open; it shows the study
- Results: 6 of 6 desktop checks pass in development and 6 of 6 against the packaged program. The 41 browser tests pass.
- Harder than expected: inside the packaged app, Electron's file functions show `app.asar` as a folder, so copying the installed program onto the disc failed. The copy now uses the plain file system (`original-fs`). Only the packaged check caught this.
- Not tried yet: burning a real CD/DVD and starting the viewer from it on another PC.

## Partial must-haves closed (2026-11-23)

- **Codecs (F01-E12, `e2e/f01-codecs.spec.ts`).** `e2e/codecs.ts` builds a synthetic file for each format during test setup, with no downloads. It uses the codec libraries' own encoders (JPEG-LS, JPEG 2000, HTJ2K, baseline JPEG) plus a small JPEG lossless encoder and RLE encoder written here, and zlib for deflate. Each file is opened and the rendered pixels are checked: inside the disc is white (or red for colour), the background black (or blue). 10 of 10 pass: JPEG lossless, baseline grey, JPEG-LS, JPEG 2000, HTJ2K, RLE, deflate, US colour YBR_FULL, JPEG YBR_FULL_422 and RLE RGB.
- **Deflate** failed at first because the header reader had no inflater. Deflated files are now unpacked once on open with the browser's own `DecompressionStream` (`inflateIfNeeded` in `index-files.ts`) and handled as ordinary explicit little endian.
- **Damaged files (F01-E14, `e2e/f01-fuzz.spec.ts`).** Seeded, so every failure reproduces. 3000 damaged headers go through the reader and the series builder. Then 120 damaged files are opened in the viewer, every series is paged through, and the demo must still open afterwards. **It found a real bug:** a file whose element length ran past its end was accepted, then made the series builder throw, and one such file stopped a whole folder from opening. The reader now checks every element's bounds, the builder reads a file completely before adding it and skips it if that fails, and a damaged frame count is capped at 20 000.
- **DICOMDIR.** In the desktop app, double-clicking or "Open with" on a DICOMDIR opens the whole disc (D03-H2). In the browser, a DICOMDIR picked alone explains that the folder should be opened instead (F01-E13). Reading DICOMDIR to skip header reads was left out: reading headers of a whole CD takes seconds.
- **Cine (D04-H1, `e2e-desktop/d04-cine.spec.ts`).** Measured in the desktop window: 15.3 fps at 15 and 30.3 fps at 30.
- The frame-rate slider's handle had no accessible name (the label was on its container); fixed.
- Results: 54 of 54 browser tests and 7 of 7 desktop checks pass.

## 2026-12-02: Raybit, CD auto-open, Releases

- **Brand.** The app is now **Raybit** (see `replica/brand.md`): a bunny icon (`app/build/icon.svg`, `npm run icons`), a violet accent (contrast check: 0 failures), the logo at the top-left of the toolbar (opens About), and on the start screen. The sweep is clean.
- **CD auto-open (D05, `e2e-desktop/d05-drive.spec.ts`).** The desktop shell looks at every drive every 2.5 s for a DICOMDIR or a DICOM folder at its root. With nothing open, a disc opens by itself (also when it was already in the drive at launch). With a study open, a message offers "Open disc". Open → "Open disc in E:" lists each disc. Not yet tried with a real CD drive.
- **Releases.** Installers have stable names (`Raybit-Setup.exe`, `Raybit-Portable.exe`, `Raybit-Mac.dmg`). Pushing a `v*` tag builds, tests and publishes them on the GitHub Releases page with `.github/release-notes.md`. The README links to `releases/latest/download/…`.
- Results: 54 of 54 browser tests and 10 of 10 desktop checks pass.

## 2026-12-02: v0.2.1 security and Mac fixes

- Electron 45.4.1 → 45.6.0 (browser security fixes). `npm audit fix` fixed the critical cross-spawn issue in the build tools. What is left is either only in build tools (tar needs 8.x, which electron-builder does not take yet) or not reached by the shipped app (uuid's buffer check, adm-zip and fflate are not in `dist/`).
- Mac: the app is now ad-hoc signed (`identity: '-'`), and the build checks the signature of the app and of the copy inside the dmg. First-open steps changed to Privacy & Security → Open Anyway, because macOS 15 dropped right-click → Open.
- Results: 54 of 54 browser tests and 10 of 10 desktop checks pass.

## 2026-12-02: web version and new icon

- Web version on GitHub Pages (holmes-99.github.io/dicom-viewer), built by `.github/workflows/pages.yml` on every app change on main, with the demo study. Checked live: the demo opens with no console errors.
- New icon: a bunny inside a glowing X-ray-blue CT scanner on its stand, flat style, no background (v0.2.2 briefly shipped a 3D couch version; v0.2.4 has the flat one (the v0.2.3 build stopped on a test race, fixed)). Built from a Figma Make concept, rebuilt on a grid in `app/build/icon.py`; a small version (no slice lines or laser) is the favicon. Checked in the toolbar and start screen.

## Next

1. Try a real patient CD in a real drive (Windows and Mac).
2. Should-haves, in build order (MPR, archive, more measurement tools).
