// Heroku/Node entry. Serves static client assets from dist/client and
// delegates everything else to the SSR fetch handler exported by the
// TanStack Start build at dist/server/server.js.
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const CLIENT_DIR = resolve(__dirname, 'dist/client')
const SERVER_ENTRY = resolve(__dirname, 'dist/server/server.js')

const { default: ssr } = await import(SERVER_ENTRY)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
}

function tryStatic(urlPath) {
  if (urlPath === '/' || urlPath === '') return null
  const safe = normalize(urlPath).replace(/^[\\/]+/, '')
  const file = join(CLIENT_DIR, safe)
  if (!file.startsWith(CLIENT_DIR)) return null
  try {
    const st = statSync(file)
    if (st.isFile()) return { file, size: st.size }
  } catch {}
  return null
}

async function nodeReqToFetch(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http'
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost'
  const url = `${proto}://${host}${req.url}`
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) for (const vv of v) headers.append(k, vv)
    else if (v != null) headers.set(k, String(v))
  }
  const init = { method: req.method, headers }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const chunks = []
    for await (const c of req) chunks.push(c)
    init.body = Buffer.concat(chunks)
  }
  return new Request(url, init)
}

async function writeFetchResponse(res, response) {
  res.statusCode = response.status
  response.headers.forEach((v, k) => res.setHeader(k, v))
  if (!response.body) return res.end()
  const reader = response.body.getReader()
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    res.write(Buffer.from(value))
  }
  res.end()
}

const server = createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0]
    const hit = tryStatic(urlPath)
    if (hit) {
      res.setHeader('Content-Type', MIME[extname(hit.file).toLowerCase()] || 'application/octet-stream')
      res.setHeader('Content-Length', hit.size)
      // Hashed asset paths get aggressive caching
      if (urlPath.startsWith('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      createReadStream(hit.file).pipe(res)
      return
    }
    const request = await nodeReqToFetch(req)
    const response = await ssr.fetch(request)
    await writeFetchResponse(res, response)
  } catch (err) {
    console.error('[server]', err)
    if (!res.headersSent) res.statusCode = 500
    res.end('Internal Server Error')
  }
})

const port = parseInt(process.env.PORT || '3000', 10)
server.listen(port, () => {
  console.log(`On War's End — listening on :${port}`)
})
