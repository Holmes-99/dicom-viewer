# Design

## Name

**Raybit**: an X-ray viewer that is a small bit of software. Said aloud it sounds like "rabbit", which is where the bunny mascot comes from.

## Icon

A CT scanner seen from the front, with a white bunny inside the lit opening and the scanning laser across it. The scanner sits on its stand. The style is flat, and the PNG has no background.

| part | colour |
| --- | --- |
| gantry | `#1E4C86` → `#0A1B36` |
| lit rim | `#7FE3FF` |
| glow | `#5CD6FF` |
| laser | `#4DF0FF` |
| bunny | white → `#D7F3FF` |
| stand | `#1A4277` → `#0A1B36` |

Files:

- `build/icon.py` draws the icon as SVG.
- `build/icon.svg` is the full icon, made with `python build/icon.py xray laser`.
- `build/icon-small.svg` is the small version without the slice lines and the laser, for the browser tab and the toolbar. It is made with `python build/icon.py xray small`.
- `npm run icons` renders `build/icon.png` (1024 px, from which electron-builder makes the Windows `.ico` and the Mac `.icns`), `electron/icon.png` (256 px) and `public/favicon.svg`.

## Colours and type

The interface is dark and low-glare, which suits reading rooms. The tokens live in `src/styles/tokens.json`; `npm run tokens` turns them into CSS variables and Tailwind classes in `src/styles/tokens.css`.

| role | token | value |
| --- | --- | --- |
| background | `bg` | `#1b1c1f` |
| panels, toolbar | `surface` / `surface-raised` | `#26282c` / `#303237` |
| image area | `viewport` | `#000000` |
| text | `text` / `text-muted` | `#e9eaec` / `#a4a8b0` |
| accent | `accent` / `accent-strong` | `#a78bfa` / `#6d4fe0` |
| measurements | `annotation` / `annotation-active` | `#ffd23f` / `#3fe0ff` |
| reference lines | `refline` | `#ffa53f` |
| sync | `sync` | `#4fd18b` |

The accent stays clear of every colour drawn on the images, so tools and measurements never look alike. Every text and background pair listed under `pairs` in `tokens.json` meets WCAG AA contrast.

Type uses Segoe UI on Windows and the system font elsewhere, at a 14 px base. Numbers and tags use Cascadia Mono or Consolas.

## Components

- **Library:** Radix primitives for menus, dialogs, tooltips and sliders, so keyboard and screen-reader behaviour comes built in.
- **Icons:** Lucide at 20 px, with a 1.75 stroke.
- **Layout:**
  - a 44 px toolbar along the top;
  - a 120 px thumbnail bar on the left;
  - a black grid of panels filling the rest.
- **Keyboard and mouse:** every action works from the keyboard, and each toolbar button shows its name and shortcut in a tooltip.

In development, Help → Design system page shows every component and state.

## Voice

Calm, plain, kind. People open scans when they are worried.

| do | don't |
| --- | --- |
| "That file isn't a DICOM image." | "Error 0x80: invalid input" |
| "Opening the disc in E:…" | "Please wait while we process your request" |
| "Not a certified medical device." | hide the notice in small print |
| short sentences, one idea each | exclamation marks |
