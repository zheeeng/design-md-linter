import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import MagicString from 'magic-string'

const OFFICIAL_ENTRY_SPECIFIER = '@google/design.md/linter'
const OFFICIAL_ENTRY_SHA256 =
  '7bbe2b312d344dbd3a367fc7d983b97d8f6a9491e8f81452ad6bf9fe6594afdc'
const DEBUG_NODE_BRANCH =
  'if (typeof process === "undefined" || process.type === "renderer" || false || process.__nwjs) {'

const VIRTUAL_PREFIX = '\0design-md-linter:'
const VIRTUAL_IDS = new Map([
  ['node:module', `${VIRTUAL_PREFIX}node-module`],
  ['node:process', `${VIRTUAL_PREFIX}node-process`],
  ['node:path', `${VIRTUAL_PREFIX}node-path`],
  ['node:url', `${VIRTUAL_PREFIX}node-url`],
  ['node:fs', `${VIRTUAL_PREFIX}node-fs`],
])

export function googleDesignMdUniversal ({ expectedVersion }) {
  const officialEntry = fileURLToPath(import.meta.resolve(OFFICIAL_ENTRY_SPECIFIER))
  const packageRoot = dirname(dirname(dirname(officialEntry)))
  const packageJsonPath = resolve(packageRoot, 'package.json')
  const specConfigPath = resolve(dirname(officialEntry), 'spec-config.yaml')
  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
  const specConfig = readFileSync(specConfigPath, 'utf8')

  return {
    name: 'design-md-linter-google-universal',

    buildStart () {
      if (packageJson.version !== expectedVersion) {
        this.error(
          `Expected @google/design.md ${expectedVersion}, received ${packageJson.version}`,
        )
      }

      const source = readFileSync(officialEntry, 'utf8')
      const actualHash = createHash('sha256').update(source).digest('hex')
      if (actualHash !== OFFICIAL_ENTRY_SHA256) {
        this.error(
          `@google/design.md/linter ${expectedVersion} has an unexpected bundle hash: ${actualHash}`,
        )
      }

      this.addWatchFile(officialEntry)
      this.addWatchFile(specConfigPath)
    },

    resolveId (source) {
      if (source === OFFICIAL_ENTRY_SPECIFIER) {
        return officialEntry
      }
      return VIRTUAL_IDS.get(source) ?? null
    },

    load (id) {
      if (id === VIRTUAL_IDS.get('node:module')) {
        return nodeModuleShim()
      }
      if (id === VIRTUAL_IDS.get('node:process')) {
        return nodeProcessShim()
      }
      if (id === VIRTUAL_IDS.get('node:path')) {
        return nodePathShim()
      }
      if (id === VIRTUAL_IDS.get('node:url')) {
        return nodeUrlShim()
      }
      if (id === VIRTUAL_IDS.get('node:fs')) {
        return nodeFsShim(specConfig)
      }
      return null
    },

    transform (code, id) {
      if (id !== officialEntry) {
        return null
      }

      const first = code.indexOf(DEBUG_NODE_BRANCH)
      const second = code.indexOf(DEBUG_NODE_BRANCH, first + 1)
      if (first === -1 || second !== -1) {
        this.error(
          'Unable to select the bundled debug browser branch: expected exactly one transform anchor',
        )
      }

      const transformed = new MagicString(code)
      transformed.overwrite(first, first + DEBUG_NODE_BRANCH.length, 'if (true) {')

      return {
        code: transformed.toString(),
        map: transformed.generateMap({ hires: true }),
      }
    },

    generateBundle (_options, bundle) {
      for (const [filename, output] of Object.entries(bundle)) {
        if (output.type !== 'chunk') {
          continue
        }
        const forbidden = [
          /\bfrom\s*["']node:/,
          /\bimport\s*\(["']node:/,
          /\brequire\s*\(["']node:/,
        ]
        for (const pattern of forbidden) {
          if (pattern.test(output.code)) {
            this.error(`${filename} retains a Node.js built-in import: ${pattern}`)
          }
        }
      }
    },
  }
}

function nodeModuleShim () {
  return `
import { Buffer } from 'buffer'

const processShim = {
  cwd: () => '/',
  emitWarning: warning => console.warn(warning),
  env: Object.create(null),
}

const modules = {
  buffer: { Buffer },
  process: processShim,
}

export function createRequire () {
  return id => {
    const module = modules[id]
    if (!module) {
      throw new Error('Unsupported bundled require: ' + id)
    }
    return module
  }
}
`
}

function nodeProcessShim () {
  return `
const processShim = {
  cwd: () => '/',
  emitWarning: warning => console.warn(warning),
  env: Object.create(null),
}

export default processShim
`
}

function nodePathShim () {
  return `
export const sep = '/'

export function resolve (...parts) {
  let resolved = ''
  for (let index = parts.length - 1; index >= -1; index -= 1) {
    const part = index >= 0 ? parts[index] : '/'
    assertPath(part)
    if (!part) continue
    resolved = part + '/' + resolved
    if (part.startsWith('/')) break
  }
  return normalize(resolved)
}

export function join (...parts) {
  return normalize(parts.filter(Boolean).join('/'))
}

export function dirname (input) {
  assertPath(input)
  if (!input) return '.'
  const normalized = trimTrailingSlashes(input)
  const index = normalized.lastIndexOf('/')
  if (index < 0) return '.'
  if (index === 0) return '/'
  return normalized.slice(0, index)
}

export function basename (input, suffix) {
  assertPath(input)
  const normalized = trimTrailingSlashes(input)
  const base = normalized.slice(normalized.lastIndexOf('/') + 1)
  return suffix && base.endsWith(suffix) ? base.slice(0, -suffix.length) : base
}

export function extname (input) {
  const base = basename(input)
  const index = base.lastIndexOf('.')
  return index > 0 ? base.slice(index) : ''
}

function normalize (input) {
  assertPath(input)
  const absolute = input.startsWith('/')
  const trailing = input.endsWith('/')
  const output = []
  for (const segment of input.split('/')) {
    if (!segment || segment === '.') continue
    if (segment === '..') {
      if (output.length && output[output.length - 1] !== '..') output.pop()
      else if (!absolute) output.push('..')
    } else {
      output.push(segment)
    }
  }
  let result = (absolute ? '/' : '') + output.join('/')
  if (!result) result = absolute ? '/' : '.'
  if (trailing && result !== '/') result += '/'
  return result
}

function trimTrailingSlashes (input) {
  let end = input.length
  while (end > 1 && input.charCodeAt(end - 1) === 47) end -= 1
  return input.slice(0, end)
}

function assertPath (input) {
  if (typeof input !== 'string') throw new TypeError('Path must be a string')
}

export default { basename, dirname, extname, join, resolve, sep }
`
}

function nodeUrlShim () {
  return `
export function fileURLToPath (input) {
  const url = typeof input === 'string' ? new URL(input) : input
  if (!url || !['file:', 'http:', 'https:'].includes(url.protocol)) {
    throw new TypeError('Unsupported module URL protocol')
  }
  if (url.protocol === 'file:' && url.hostname && url.hostname !== 'localhost') {
    throw new TypeError('File URL host must be empty or localhost')
  }
  return decodeURIComponent(url.pathname)
}
`
}

function nodeFsShim (specConfig) {
  return `
const specConfig = ${JSON.stringify(specConfig)}

export function readFileSync (_path, encoding) {
  if (encoding !== undefined && encoding !== 'utf8' && encoding !== 'utf-8') {
    throw new TypeError('Only UTF-8 text reads are supported by design-md-linter')
  }
  return specConfig
}
`
}
