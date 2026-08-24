import { readFileSync } from 'node:fs'

const javascript = readFileSync(new URL('../dist/index.mjs', import.meta.url), 'utf8')
const declarations = readFileSync(new URL('../dist/index.d.ts', import.meta.url), 'utf8')
const googleLicense = readFileSync(
  new URL('../dist/LICENSE.google-design-md', import.meta.url),
  'utf8',
)

const forbiddenRuntimePatterns = [
  /\bfrom\s*["']node:/,
  /\bimport\s*\(["']node:/,
  /\brequire\s*\(["']node:/,
  /\bprocess\.cwd\b/,
]

for (const pattern of forbiddenRuntimePatterns) {
  if (pattern.test(javascript)) {
    throw new Error(`dist/index.mjs contains a Node.js built-in import: ${pattern}`)
  }
}

if (declarations.includes('@google/design.md')) {
  throw new Error('dist/index.d.ts exposes @google/design.md as a consumer dependency')
}

if (!javascript.includes('function createDesignReport')) {
  throw new Error('dist/index.mjs does not expose createDesignReport')
}

if (!googleLicense.includes('Apache License')) {
  throw new Error('dist does not contain the @google/design.md Apache license')
}

console.log('Verified universal distribution boundaries.')
