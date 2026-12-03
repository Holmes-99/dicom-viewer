<p align="center">
  <img src="build/icon.png" alt="Raybit icon: a white bunny inside a glowing blue CT scanner" width="128" height="128">
</p>

<h1 align="center">Raybit</h1>

<p align="center">A free DICOM viewer for CT, MRI and X-ray images. Windows and Mac, fully offline, or right in your browser.</p>

<p align="center">
  <a href="https://github.com/Holmes-99/dicom-viewer/releases/latest/download/Raybit-Setup.exe"><b>Download for Windows</b></a>
  ·
  <a href="https://github.com/Holmes-99/dicom-viewer/releases/latest/download/Raybit-Portable.exe">Windows portable</a>
  ·
  <a href="https://github.com/Holmes-99/dicom-viewer/releases/latest/download/Raybit-Mac.dmg"><b>Download for Mac</b></a>
  ·
  <a href="https://holmes-99.github.io/dicom-viewer/"><b>Use it in your browser</b></a>
  <br>
  <a href="https://github.com/Holmes-99/dicom-viewer/releases">All versions and release notes</a>
</p>

<p align="center">
  <img src="docs/images/mri-compare.png" alt="Raybit showing a knee MRI in four panels: sagittal, coronal and axial PD and sagittal T1, with reference lines and patient data hidden" width="900">
</p>

## Status

Feature-complete and in everyday use: I built it for my father and brother, and they and some of their doctor colleagues use it.

## What it does

- Put in a patient CD or DVD and it opens by itself. You can also open a folder, files or a ZIP archive, or drag them onto the window.
- Scroll through slices, window/level with CT presets, zoom, pan, rotate, flip and invert.
- Measure lengths, angles, Cobb angles, ellipses and rectangles, and calibrate lengths.
- Show up to 25 series side by side, with auto sync and reference lines.
- Play cine loops, read every DICOM tag, and export JPEG, PNG or BMP images.
- Make a patient disc folder that has a DICOMDIR and a copy of the viewer.
- Reads compressed images too: JPEG, JPEG Lossless, JPEG-LS, JPEG 2000, HTJ2K, RLE and Deflate.

<p align="center">
  <img src="docs/images/mri-single.png" alt="A coronal knee MRI slice filling the Raybit window" width="900">
</p>

The desktop app never connects to the internet. Your images stay on your computer.

The browser version is the same viewer. It opens images from your computer and never uploads them. Opening a patient disc by itself and making a disc folder are in the desktop app.

## First start

The downloads are not code-signed, so your computer warns you once:

- **Windows:** "Windows protected your PC". Click **More info**, then **Run anyway**.
- **Mac:** open Raybit once, and close the message that says Apple could not check it. Then open System Settings → **Privacy & Security**, scroll down, click **Open Anyway** next to Raybit DICOM Viewer, and confirm. After that it opens normally.

## Not a medical device

Raybit shows images. It is not a certified medical device. The clinician reading the images is responsible for any diagnosis.

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

- Committers and reviewers: [Holmes-99](https://github.com/Holmes-99)
- Approvers: [Holmes-99](https://github.com/Holmes-99)

Every Windows release is built by GitHub Actions from the code in this repository, and each one is approved by hand before it is signed.

### Privacy

This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it.

## License

Raybit is free and open source under the [MIT License](LICENSE).

The toolbar icons of the classic edition (`src/classic/icons`) are © Medixant (RadiAnt DICOM Viewer), used with permission, and are not covered by the MIT License.

## For developers

Raybit is built with Electron, React, TypeScript and Cornerstone3D.

```
npm install
npm run demo
npm run dev
```

- [CONTRIBUTING](.github/CONTRIBUTING.md): setting up, commands, pull requests and releases
- [docs/architecture.md](docs/architecture.md): how the viewer, the desktop shell and the offline lock fit together
- [docs/design.md](docs/design.md): the icon, colours, type and voice
- [docs/testing.md](docs/testing.md): the browser and desktop tests
- [docs/CHANGELOG.md](docs/CHANGELOG.md): what changed in each version
- [SECURITY](.github/SECURITY.md): reporting a security problem privately
