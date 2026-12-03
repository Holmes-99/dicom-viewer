# Contributing

Thanks for helping with Raybit. Bug reports and pull requests are welcome.

## Set up

You need Node.js 22.

```
npm install
npm run demo     # makes the made-up demo study in public/demo
npm run dev      # the viewer in your browser at http://localhost:5173
npm run app      # the desktop app (after npm run build)
```

## Commands

| command | does |
| --- | --- |
| `npm run build` | type-checks and builds the viewer into `dist/` |
| `npm run lint` | runs oxlint |
| `npm test` | the browser tests |
| `npm run test:desktop` | the desktop tests (after `npm run build`) |
| `npm run dist` | builds the Windows installer and portable exe, or the Mac dmg on a Mac, into `release/` |
| `npm run dev:classic`, `test:classic`, `dist:classic` | the same for the classic-layout edition (`src/edition.ts`); a tag like `v1.0.0-classic` releases it, never as the latest release |
| `npm run icons` | renders the app icons from `build/icon.svg` |
| `npm run tokens` | regenerates `src/styles/tokens.css` from `tokens.json` |

## Pull requests

- Keep each pull request to one change, and add or update a test for it.
- Run `npm run build`, `npm run lint` and the browser tests before sending it.
- Never add network access to the desktop app. It must stay offline.
- Never commit real patient images. Use the demo study or files the tests make.

See [docs/architecture.md](../docs/architecture.md) for how the app fits together, [docs/design.md](../docs/design.md) for colours, type and components, and [docs/testing.md](../docs/testing.md) for the tests.

## Releases

Update the version in `package.json` and add it to `docs/CHANGELOG.md`, then push a tag such as `v0.2.5`. GitHub builds and tests the Windows and Mac versions and publishes them on the Releases page.
