import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { spawn } from 'node:child_process'

const root = new URL('../', import.meta.url)
const bundle = readFileSync(new URL('dist/index.mjs', root))
const source = `---
name: Browser Smoke
colors:
  primary: "#1457FF"
  on-primary: "#FFFFFF"
---

## Overview

Browser smoke fixture.
`

const page = `<!doctype html>
<html>
  <body data-status="running">
    <script type="module">
      try {
        const { createDesignReport } = await import('/dist/index.mjs')
        const report = createDesignReport(${JSON.stringify(source)})
        const passed =
          report.tokens.name === 'Browser Smoke' &&
          report.tokens.colors.primary === '#1457ff' &&
          typeof globalThis.process === 'undefined'
        document.body.dataset.status = passed ? 'passed' : 'failed'
        document.body.textContent = JSON.stringify({
          name: report.tokens.name,
          primary: report.tokens.colors.primary,
          summary: report.summary,
        })
      } catch (error) {
        document.body.dataset.status = 'error'
        document.body.textContent = error?.stack ?? String(error)
      }
    </script>
  </body>
</html>`

const server = createServer((request, response) => {
  if (request.url === '/dist/index.mjs') {
    response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
    response.end(bundle)
    return
  }
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(page)
})

await new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(0, '127.0.0.1', resolve)
})

const address = server.address()
if (!address || typeof address === 'string') {
  server.close()
  throw new Error('Unable to determine browser smoke-test server port')
}

const profile = mkdtempSync(join(tmpdir(), 'design-md-linter-chrome-'))
try {
  const chrome = findChrome()
  const result = await run(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--virtual-time-budget=5000',
    `--user-data-dir=${profile}`,
    '--dump-dom',
    `http://127.0.0.1:${address.port}/`,
  ])

  if (result.code !== 0 || !result.stdout.includes('data-status="passed"')) {
    throw new Error(
      `Browser smoke test failed.\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
    )
  }
  console.log('Verified distribution in a real Chromium browser.')
} finally {
  await new Promise(resolve => server.close(resolve))
  rmSync(profile, { force: true, recursive: true })
}

function findChrome () {
  const candidates = [
    process.env.CHROME_PATH,
    ...findPlaywrightHeadlessShells(),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ...searchPath(['google-chrome', 'chromium', 'chromium-browser']),
  ].filter(Boolean)
  const executable = candidates.find(candidate => existsSync(candidate))
  if (!executable) {
    throw new Error('Chrome or Chromium was not found; set CHROME_PATH to its executable')
  }
  return executable
}

function findPlaywrightHeadlessShells () {
  const roots = [
    join(homedir(), 'Library', 'Caches', 'ms-playwright'),
    join(homedir(), '.cache', 'ms-playwright'),
  ]
  return roots.flatMap(root => findNamedFiles(root, 'headless_shell', 3))
}

function findNamedFiles (directory, filename, depth) {
  if (depth < 0 || !existsSync(directory)) return []
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name)
    if (entry.isFile() && entry.name === filename) return [path]
    return entry.isDirectory() ? findNamedFiles(path, filename, depth - 1) : []
  })
}

function searchPath (names) {
  return (process.env.PATH ?? '')
    .split(delimiter)
    .flatMap(directory => names.map(name => join(directory, name)))
}

function run (command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    const timeout = setTimeout(() => {
      child.kill('SIGKILL')
    }, 30_000)
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', chunk => { stdout += chunk })
    child.stderr.on('data', chunk => { stderr += chunk })
    child.once('error', error => {
      clearTimeout(timeout)
      reject(error)
    })
    child.once('close', code => {
      clearTimeout(timeout)
      resolve({ code, stderr, stdout })
    })
  })
}
