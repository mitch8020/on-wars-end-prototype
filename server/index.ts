// Heroku/Node entry. Replaces the old server.mjs. Hosts:
//  - /api/* JSON endpoints
//  - /api/events/:scenarioId SSE stream
//  - dist/client/* static assets
//  - everything else falls through to the TanStack Start SSR fetch handler
//    exported by dist/server/server.js (only available after `vite build`).
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { getDb } from './db'
import {
  attachIdentityCookie,
  createPlayer,
  getPlayer,
} from './identity'
import { claimSeat, dispatchAction, getGameState, leaveSeat, listScenarios, viewRoom } from './rooms'
import { subscribe } from './sse'
import type { Action, CountryId, ScenarioId } from '../src/game/types'
import { isCountryId } from '../src/game/types'
import { isScenarioId } from '../src/game/scenarios/scenario-0'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const ROOT = resolve(__dirname, '..')
const CLIENT_DIR = resolve(ROOT, 'dist/client')
const SERVER_ENTRY = resolve(ROOT, 'dist/server/server.js')

type SsrModule = { default: { fetch: (req: Request) => Promise<Response> } }

let ssr: SsrModule | null = null
try {
  ssr = (await import(pathToFileURL(SERVER_ENTRY).href)) as SsrModule
} catch (err) {
  console.warn('[server] dist/server/server.js not found — run `vite build` first. SSR disabled.', (err as Error).message)
}

// =====================================================================
// Helpers
// =====================================================================
const MIME: Record<string, string> = {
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

function tryStatic(urlPath: string) {
  if (urlPath === '/' || urlPath === '') return null
  const safe = normalize(urlPath).replace(/^[\\/]+/, '')
  const file = join(CLIENT_DIR, safe)
  if (!file.startsWith(CLIENT_DIR)) return null
  try {
    const st = statSync(file)
    if (st.isFile()) return { file, size: st.size }
  } catch {
    /* not found */
  }
  return null
}

async function readJson<T = unknown>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = []
  for await (const c of req) chunks.push(c as Buffer)
  if (chunks.length === 0) return {} as T
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as T
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

function notFound(res: ServerResponse) {
  sendJson(res, 404, { error: 'Not found' })
}

// =====================================================================
// SSR translation
// =====================================================================
async function nodeReqToFetch(req: IncomingMessage): Promise<Request> {
  const proto = (req.headers['x-forwarded-proto'] as string) || 'http'
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'localhost'
  const url = `${proto}://${host}${req.url ?? '/'}`
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) {
    if (Array.isArray(v)) for (const vv of v) headers.append(k, vv)
    else if (v != null) headers.set(k, String(v))
  }
  const init: RequestInit = { method: req.method, headers }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const chunks: Buffer[] = []
    for await (const c of req) chunks.push(c as Buffer)
    init.body = Buffer.concat(chunks)
  }
  return new Request(url, init)
}

async function writeFetchResponse(res: ServerResponse, response: Response) {
  res.statusCode = response.status
  response.headers.forEach((v, k) => res.setHeader(k, v))
  const body = response.body
  if (body === null) {
    res.end()
    return
  }
  const reader = body.getReader()
  let done = false
  while (!done) {
    const result = await reader.read()
    done = result.done
    if (done) continue
    res.write(Buffer.from(result.value))
  }
  res.end()
}

// =====================================================================
// API routing
// =====================================================================
async function handleApi(req: IncomingMessage, res: ServerResponse, urlPath: string): Promise<boolean> {
  // GET /api/identity — current player or 401
  if (urlPath === '/api/identity' && req.method === 'GET') {
    const p = await getPlayer(req)
    if (!p) return sendJson(res, 401, { error: 'No identity' }), true
    return sendJson(res, 200, { id: p._id, name: p.name }), true
  }
  // POST /api/identity { name } — create player + cookie
  if (urlPath === '/api/identity' && req.method === 'POST') {
    const body = await readJson<{ name?: string }>(req)
    if (!body.name) return sendJson(res, 400, { error: 'Name required' }), true
    const p = await createPlayer(body.name)
    attachIdentityCookie(res, p._id)
    return sendJson(res, 200, { id: p._id, name: p.name }), true
  }
  // GET /api/lobby — list of scenarios with seat status
  if (urlPath === '/api/lobby' && req.method === 'GET') {
    const p = await getPlayer(req)
    return sendJson(res, 200, await listScenarios(p?._id ?? null)), true
  }
  // GET /api/scenarios/:id/room — current room view
  let m = urlPath.match(/^\/api\/scenarios\/([^/]+)\/room$/)
  if (m && req.method === 'GET') {
    const sid = m[1]
    if (!isScenarioId(sid)) return notFound(res), true
    const p = await getPlayer(req)
    return sendJson(res, 200, await viewRoom(sid, p?._id ?? null)), true
  }
  // POST /api/scenarios/:id/claim { seat }
  m = urlPath.match(/^\/api\/scenarios\/([^/]+)\/claim$/)
  if (m && req.method === 'POST') {
    const sid = m[1]
    if (!isScenarioId(sid)) return notFound(res), true
    const p = await getPlayer(req)
    if (!p) return sendJson(res, 401, { error: 'Identity required' }), true
    const body = await readJson<{ seat?: string }>(req)
    if (!body.seat || !isCountryId(body.seat)) return sendJson(res, 400, { error: 'seat required' }), true
    const result = await claimSeat(sid, body.seat, p._id)
    if (!result.ok) return sendJson(res, 409, { error: result.reason }), true
    return sendJson(res, 200, result.view), true
  }
  // POST /api/scenarios/:id/leave
  m = urlPath.match(/^\/api\/scenarios\/([^/]+)\/leave$/)
  if (m && req.method === 'POST') {
    const sid = m[1]
    if (!isScenarioId(sid)) return notFound(res), true
    const p = await getPlayer(req)
    if (!p) return sendJson(res, 401, { error: 'Identity required' }), true
    return sendJson(res, 200, await leaveSeat(sid, p._id)), true
  }
  // GET /api/scenarios/:id/state
  m = urlPath.match(/^\/api\/scenarios\/([^/]+)\/state$/)
  if (m && req.method === 'GET') {
    const sid = m[1]
    if (!isScenarioId(sid)) return notFound(res), true
    const p = await getPlayer(req)
    const state = await getGameState(sid)
    const room = await viewRoom(sid, p?._id ?? null)
    return sendJson(res, 200, { state, room }), true
  }
  // POST /api/scenarios/:id/dispatch { action }
  m = urlPath.match(/^\/api\/scenarios\/([^/]+)\/dispatch$/)
  if (m && req.method === 'POST') {
    const sid = m[1]
    if (!isScenarioId(sid)) return notFound(res), true
    const p = await getPlayer(req)
    if (!p) return sendJson(res, 401, { error: 'Identity required' }), true
    const body = await readJson<{ action?: Action }>(req)
    if (!body.action) return sendJson(res, 400, { error: 'action required' }), true
    const result = await dispatchAction(sid, p._id, body.action)
    if (!result.ok) return sendJson(res, 409, { error: result.reason }), true
    return sendJson(res, 200, { state: result.state }), true
  }
  // GET /api/events/:id — SSE
  m = urlPath.match(/^\/api\/events\/([^/]+)$/)
  if (m && req.method === 'GET') {
    const sid = m[1]
    if (!isScenarioId(sid)) return notFound(res), true
    subscribe(sid, res)
    return true
  }
  return false
}

// =====================================================================
// Server
// =====================================================================
const server = createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0]

    if (urlPath.startsWith('/api/')) {
      const handled = await handleApi(req, res, urlPath)
      if (!handled) notFound(res)
      return
    }

    const hit = tryStatic(urlPath)
    if (hit) {
      res.setHeader('Content-Type', MIME[extname(hit.file).toLowerCase()] || 'application/octet-stream')
      res.setHeader('Content-Length', hit.size)
      if (urlPath.startsWith('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      createReadStream(hit.file).pipe(res)
      return
    }

    if (!ssr) {
      res.statusCode = 503
      res.end('SSR not built. Run `vite build` first.')
      return
    }
    const request = await nodeReqToFetch(req)
    const response = await ssr.default.fetch(request)
    await writeFetchResponse(res, response)
  } catch (err) {
    console.error('[server]', err)
    if (!res.headersSent) res.statusCode = 500
    res.end('Internal Server Error')
  }
})

const port = parseInt(process.env.PORT || '3000', 10)
await getDb()
server.listen(port, () => {
  console.log(`On War's End — listening on :${port}`)
})
