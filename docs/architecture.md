# Architecture

Raybit is one viewer that runs in two places:

- **The desktop app** (Windows and Mac): the viewer inside Electron. It reads discs, folders and files, and never connects to the internet.
- **The web version** (GitHub Pages): the same viewer in a browser tab. It opens files the user picks and never uploads them.

```
src/            the viewer (React + TypeScript), shared by both
  viewer/       the viewer screen: panels, tools, dialogs, the Cornerstone3D engine
  dicom/        reading files, folders, ZIPs and DICOMDIRs; where the files come from
  components/   buttons, menus, dialogs, tables
  styles/       design tokens (tokens.json → tokens.css)
electron/       the desktop shell: window, offline lock, drives, disc folders
```

## Stack

| part | choice | why |
| --- | --- | --- |
| desktop shell | Electron | Runs the same viewer on Windows and Mac, with the same Chromium graphics on every computer. |
| interface | React 19, TypeScript, Vite, Tailwind | |
| image rendering | Cornerstone3D (MIT) | Fast 2D stacks on any GPU through WebGL2. |
| pixel decoding | Cornerstone's WASM codecs | JPEG, JPEG Lossless, JPEG-LS, JPEG 2000, HTJ2K, RLE. Decoding in WASM keeps a hostile file inside its own memory. |
| DICOM parsing | dicom-parser, plus a character-set decoder | |
| ZIP | @zip.js/zip.js | Includes password-protected (AES) archives. |
| packaging | electron-builder | Per-user Windows installer, portable exe, universal Mac dmg. |
| tests | Playwright | In the browser and against the packaged desktop app. |

There are no accounts, servers, updates, telemetry or crash reports.

## Where files come from

`src/dicom/types.ts` defines a `DataSource`. Screens never know which one they use:

- `desktop.ts` asks the desktop shell, through `window.viewer`.
- `webSource.ts` uses the browser's file picker and drag and drop.

## The desktop bridge

The page gets one object, `window.viewer` (`electron/preload.cjs`). It has no Node, no paths and no file system access:

| call | does |
| --- | --- |
| `onOpenRequest(cb)` | files handed to the app: double-click, "Open with", drag onto the Dock or taskbar, a second launch, the disc launcher |
| `drives.watch(cb)`, `drives.open(id)` | patient discs in the drives, checked every 2.5 seconds; a disc opens by itself when nothing else is open |
| `disc.caps/begin/file/finish` | Export → Prepare disc folder: the study, a DICOMDIR, a copy of the viewer and `autorun.inf` |
| `version()` | the app version for the About box |

File bytes come in through `app://viewer/@file/{token}`, so large files are not copied through messages. Tokens exist only for files the user opened.

## The offline lock

The desktop app being offline is enforced in code:

- The page loads only from the `app://` protocol. Its content security policy allows `app:`, `blob:` and `data:` only.
- Every `http`, `https` and `ws` request is cancelled. A desktop test checks that a request to the internet fails.
- No auto-updater and no crash reporter, and spell-check dictionaries are turned off.
- `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`. Navigation and new windows are blocked.

## Hostile files

Discs come from strangers:

- DICOM is parsed in the sandboxed page and decoded in WASM. The desktop side only lists files and reads bytes; it never parses DICOM.
- A damaged file is skipped and counted, and the rest of the folder still opens. A fuzz test covers this.

## Builds and releases

- `.github/workflows/build.yml`: pushing a tag like `v0.2.4` does the following:
  - builds Windows and Mac on GitHub's machines;
  - runs the desktop tests against the built program;
  - publishes `Raybit-Setup.exe`, `Raybit-Portable.exe` and `Raybit-Mac.dmg` with `.github/release-notes.md`.

  The file names never change, so `releases/latest/download/<name>` always gets the newest version.
- `.github/workflows/pages.yml`: every change to the viewer on `main` rebuilds the web version.
- The Mac app has an ad-hoc signature, so a downloaded copy is not called "damaged". The Windows app is unsigned (see the README's code signing policy).
