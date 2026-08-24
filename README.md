# design-md-linter

`@google/design.md/linter` packaged as one environment-independent ESM module
for browsers and Node.js.

The package preserves the official linter implementation and adds a serializable
report adapter. It does not maintain a second DESIGN.md parser.

## Install

```bash
pnpm add design-md-linter
```

## Usage

```ts
import { createDesignReport, lint } from 'design-md-linter'

const source = `---
name: Demo
colors:
  primary: "#1457FF"
---

## Overview

Demo design system.
`

const officialReport = lint(source)
const designReport = createDesignReport(source)

console.log(officialReport.summary)
console.log(designReport.tokens.colors.primary)
```

`lint()` preserves the official report, including its `Map` instances.
`createDesignReport()` returns a JSON-serializable object containing findings,
sections, normalized tokens, and Tailwind configuration.

## Build guarantees

- `@google/design.md` is pinned to an exact supported version.
- The official linter bundle is checked by SHA-256 before transformation.
- The specification YAML is embedded at build time.
- The published JavaScript contains no Node.js built-in imports.
- Public declarations do not reference `@google/design.md`.
- Distribution tests execute the same bundle in Node.js and a real Chromium browser.
- The official Apache-2.0 license is shipped with the generated distribution.

## Development

```bash
pnpm install
pnpm verify
```

The browser smoke test locates Chrome or Chromium automatically. Set
`CHROME_PATH` when the executable is installed in a non-standard location.
