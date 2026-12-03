# Security

Raybit opens medical images that may come from strangers, so security problems matter.

## Reporting a problem

Please don't open a public issue for a security problem. Report it privately through GitHub instead: on the repository's **Security** tab, click **Report a vulnerability**.

Say what the problem is and how to reproduce it. Don't attach real patient images.

## Supported versions

Only the latest release gets fixes.

## How Raybit is built to be safe

- The desktop app never connects to the internet, and the code blocks every network request.
- The viewer page runs sandboxed with no file system access. It can read only files the user opened.
- Images are decoded in WASM, and damaged files are skipped instead of stopping the app.

[docs/architecture.md](../docs/architecture.md) has the details.
