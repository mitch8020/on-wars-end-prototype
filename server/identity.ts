import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { getDb } from './db'
import type { PlayerRecord } from './db'

const COOKIE = 'owe_pid'
const ONE_YEAR = 60 * 60 * 24 * 365

export function parseCookies(req: IncomingMessage): Record<string, string> {
  const header = req.headers.cookie
  if (!header) return {}
  const out: Record<string, string> = {}
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k) out[k] = decodeURIComponent(rest.join('='))
  }
  return out
}

export function setCookie(res: ServerResponse, name: string, value: string, maxAgeSec: number) {
  const v = `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`
  const existing = res.getHeader('Set-Cookie')
  if (Array.isArray(existing)) res.setHeader('Set-Cookie', [...existing, v])
  else if (existing) res.setHeader('Set-Cookie', [String(existing), v])
  else res.setHeader('Set-Cookie', v)
}

export async function getPlayer(req: IncomingMessage): Promise<PlayerRecord | null> {
  const cookies = parseCookies(req)
  const id = cookies[COOKIE]
  if (!id) return null
  const db = await getDb()
  return await db.players.findById(id)
}

export async function createPlayer(name: string): Promise<PlayerRecord> {
  const db = await getDb()
  const trimmed = name.trim().slice(0, 40)
  if (!trimmed) throw new Error('Name required.')
  const record: PlayerRecord = { _id: randomUUID(), name: trimmed, createdAt: new Date() }
  await db.players.insert(record)
  return record
}

export function attachIdentityCookie(res: ServerResponse, playerId: string) {
  setCookie(res, COOKIE, playerId, ONE_YEAR)
}
