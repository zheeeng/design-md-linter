import { copyFileSync } from 'node:fs'

const source = new URL('../node_modules/@google/design.md/LICENSE', import.meta.url)
const destination = new URL('../dist/LICENSE.google-design-md', import.meta.url)

copyFileSync(source, destination)
