# Brand: Raybit

Decided 2026-12-02. Holmes-99 asked for a name that sounds like radiology, and left the choice to us.

## The name

**Raybit**: an X-**ray** viewer that is a little **bit** of software (free, offline, small). Said aloud it sounds like "rabbit", which gives the mascot: a cute bunny.

Why not a rhyme on the original: a name like "Radiance", "Radient" or "Radix" sounds and looks like the original's name. That is the test trademark offices use for confusion in the same class (medical imaging software), so it was ruled out.

### Candidates (20)

| style | candidates |
| --- | --- |
| descriptive | ScanView Free, SliceView, DiscView, FilmBox |
| compound | Raybit, Scanlet, Slicewise, Glowbone, Peekray |
| invented | Ossi, Voxo, Radeo, Lumio |
| metaphor | Lightbox, Lantern, Window |
| verb / playful | Peeka, Peek, Skelly, Boo |

### Short list (5)

| name | for | against |
| --- | --- | --- |
| **Raybit** (chosen) | X-ray + "rabbit": radiology and cute; 6 letters; easy to spell after hearing it | "Ray" is common in imaging names (mRay exists: different word) |
| Scanlet | small scanner, friendly | close to "scarlet"; says "scan" more than "view" |
| Peeka | "peek inside", playful | weak on radiology |
| Glowbone | very visual, X-ray glow on a bone | long, a bit spooky for patients |
| Ossi | bone (Latin "os"), cute | too close to OsiriX, another DICOM viewer: **cut** |

### Checks (screening, not legal clearance)

| check | Raybit | Scanlet |
| --- | --- | --- |
| web: name + DICOM / medical imaging | 2026-12-02: no product of that name found (closest: "mRay", a different word) | 2026-12-02: nothing found |
| US trademark (tmsearch.uspto.gov, classes 9 and 42) | to run | to run |
| EU trademark (euipo.europa.eu / TMview) | to run | to run |
| Canada (ise-isde trademarks database) | to run | to run |
| WIPO Global Brand Database | to run | to run |
| domain (raybit.app, raybit.org, getraybit.com) | to run | to run |
| App Store, Microsoft Store, Play: exact name | to run | to run |
| handles (GitHub, X, Instagram) | to run | to run |

Before spending money on the name (domain, signing certificate in that name), have a trademark lawyer do a proper search.

## Mascot and icon

- **The idea:** a friendly white bunny peeking out of a dark viewing screen, with a soft violet glow like a lit film. Cute for patients, calm for doctors.
- **Mark type:** symbol (the bunny tile) plus the wordmark "Raybit" in the system font.
- **Must work at 16 px:** the silhouette alone (two ears and a round head) has to read; details (eyes, nose, glow) can disappear.
- **Deliverables:** `app/build/icon.svg` (master), `app/build/icon.png` 1024×1024 (made from the SVG by `npm run icons`; electron-builder turns it into the Windows .ico and Mac .icns), `app/public/favicon.svg`.
- **Must not resemble the original's mark.** The original uses an ant mascot. No insects, no ant-like shapes, no antennae.

## Palette

Same dark, low-glare viewer surfaces (a dark UI is what reading rooms need, not a brand choice). New brand hue: **violet** (`accent #a78bfa`, `accent-strong #6d4fe0`). The provisional blue is gone. Violet is also clear of every viewport colour: annotations yellow, active annotation cyan, reference lines orange, sync green. Contrast is checked with `python replica-design/contrast.py replica/design/tokens.json`.

## Voice

Calm, plain, kind.

- calm, not clinical: "Your images are ready", not "Operation completed successfully"
- plain, not dumbed down: say "series" and "DICOMDIR" where users expect them, and explain once
- kind, not cute in the text: the bunny is cute, the words are steady (people open scans when they are worried)

| do | don't |
| --- | --- |
| "That file isn't a DICOM image." | "Error 0x80: invalid input" |
| "Opening the disc in E:…" | "Please wait while we process your request" |
| "Not a certified medical device." | hide the notice in small print |
| "Choose an empty folder." | "Invalid target directory" |
| short sentences, one idea each | exclamation marks |
