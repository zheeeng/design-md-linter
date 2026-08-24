import { lint as officialLint } from '@google/design.md/linter'

import {
  createDesignReport,
  lint as universalLint,
  toDesignReport,
} from '../dist/index.mjs'

const source = `---
name: Distribution Parity
colors:
  primary: "#123456"
  on-primary: "#FFFFFF"
rounded:
  md: 8px
---

## Overview

Distribution parity fixture.
`

const expected = toDesignReport(officialLint(source))
const actual = createDesignReport(source)

if (JSON.stringify(actual) !== JSON.stringify(expected)) {
  throw new Error('Universal distribution differs from the official Node.js linter')
}

const raw = universalLint(source)
if (!(raw.designSystem.colors instanceof Map)) {
  throw new Error('Universal lint() did not preserve the official Map-based report')
}

console.log('Verified Node.js distribution parity with @google/design.md/linter.')
