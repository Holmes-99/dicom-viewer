# Changelog

## Classic edition 1.0.1 (2026-12-04)

- The toolbar now uses RadiAnt DICOM Viewer's own icons, in the same order, with permission from Medixant. The Help button shows the Raybit bunny.
- RadiAnt's look: the grey toolbar, Tahoma text, the patient and study headers, grey series tiles and yellow image details.
- Toolbar icons © Medixant (RadiAnt DICOM Viewer), used with permission. They ship only in the classic edition and are not under the MIT License; the main edition and the web version keep Raybit's own icons.
- Windows only.

## Classic edition 1.0.0 (2026-12-03)

A separate edition for long-time users of older desktop DICOM viewers, on its own release (never the latest one). The same viewer with a classic layout: a wide series column with the patient and study on top, a title strip over each image, bigger toolbar buttons, the image details in the classic corners, a status bar, and the patient and series in the window title. Built from the same code, so fixes reach both editions.

- Tests: the length measurement test waits for the settled value, so it no longer fails on a busy machine.

## 0.2.5 (2026-12-03)

- The installed app is now called Raybit DICOM Viewer, so searching for "DICOM" or "viewer" in the Start menu or Spotlight finds it. Settings carry over from earlier versions.
- A short start-up screen with the name and its maker, shown only while the viewer loads.
- Help → About Raybit shows the full name, the maker and the version.
- Sync now only moves panels cut the same way. A coronal panel no longer jumps when a sagittal one is scrolled, and no longer loses its zoom.
- A series put into a panel always starts fitted to the panel.
- Hide patient data also hides the scan date.

## 0.2.4 (2026-12-02)

- The flat app icon: a bunny inside a glowing X-ray-blue CT scanner on its stand.
- A desktop test now puts its test disc in all at once, so it never sees half a disc.

## 0.2.2 (2026-12-02)

- New app icon.
- The web version: the same viewer in the browser, on GitHub Pages.

## 0.2.1 (2026-12-02)

- Electron 45.6.0, with the latest browser security fixes, plus security fixes in the build tools.
- The Mac app is signed ad hoc, so a downloaded copy is no longer called "damaged". The first-open steps now go through Privacy & Security.

## 0.2.0 (2026-12-02)

The first release.

- Open patient CDs and DVDs (a disc in the drive opens by itself), folders, files and ZIP archives, including password-protected ZIPs.
- Scroll, window/level with CT presets, zoom, pan, rotate, flip and invert.
- Measure lengths, angles, Cobb angles, ellipses and rectangles, and calibrate lengths.
- Up to 25 series side by side, with sync and reference lines.
- Cine, the full DICOM tag list, and JPEG, PNG and BMP export.
- Export → Prepare disc folder: a study with a DICOMDIR and a copy of the viewer, ready to burn.
- Compressed images: JPEG, JPEG Lossless, JPEG-LS, JPEG 2000, HTJ2K, RLE and Deflate.
- Windows installer, Windows portable version and Mac app. Fully offline.
