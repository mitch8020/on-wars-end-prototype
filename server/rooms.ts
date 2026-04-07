// Authoritative room logic. Wraps the pure reducer with seat ownership,
// auto-start on full lobby, and end-of-game archival.
import { randomUUID } from 'node:crypto'
import { reduce } from '../src/game/reducer'
import { setupGame } from '../src/game/setup'
import { SCENARIOS } from '../src/game/scenarios/scenario-0'
import type { Action, CountryId, GameState, ScenarioId } from '../src/game/types'
import { getDb } from './db'
import type { RoomRecord } from './db'
import { broadcast } from './sse'

export type SeatView = {
  countryId: CountryId
  countryName: string
  playerId: string | null
  playerName: string | null
  isYou: boolean
}

export type RoomView = {
  roomId: string
  scenarioId: ScenarioId
  scenarioName: string
  status: 'lobby' | 'in-progress' | 'ended'
  seats: SeatView[]
  full: boolean
  yourSeat: CountryId | null
  briefing: string
}

async function ensureRoom(scenarioId: ScenarioId): Promise<RoomRecord> {
  const db = await getDb()
  let room = await db.rooms.findByScenario(scenarioId)
  if (room) return room
  const scenario = SCENARIOS[scenarioId]
  const seats: Record<string, string | null> = {}
  for (const c of scenario.countries) seats[c] = null
  room = {
    _id: randomUUID(),
    scenarioId,
    status: 'lobby',
    seats,
    gameState: null,
    version: 0,
    createdAt: new Date(),
    endedAt: null,
  }
  await db.rooms.upsert(room)
  return room
}

async function resolvePlayerName(playerId: string | null): Promise<string | null> {
  if (!playerId) return null
  const db = await getDb()
  const p = await db.players.findById(playerId)
  return p?.name ?? null
}

export async function viewRoom(scenarioId: ScenarioId, viewerPlayerId: string | null): Promise<RoomView> {
  const room = await ensureRoom(scenarioId)
  const scenario = SCENARIOS[scenarioId]
  const seats: SeatView[] = []
  for (const cid of scenario.countries) {
    const playerId = room.seats[cid] ?? null
    seats.push({
      countryId: cid,
      countryName: cid.charAt(0).toUpperCase() + cid.slice(1),
      playerId,
      playerName: await resolvePlayerName(playerId),
      isYou: !!viewerPlayerId && playerId === viewerPlayerId,
    })
  }
  const filled = seats.every((s) => s.playerId !== null)
  const yourSeat = seats.find((s) => s.isYou)?.countryId ?? null
  return {
    roomId: room._id,
    scenarioId,
    scenarioName: scenario.name,
    status: room.status,
    seats,
    full: filled,
    yourSeat,
    briefing: scenario.briefing,
  }
}

export async function listScenarios(viewerPlayerId: string | null): Promise<RoomView[]> {
  const ids = Object.keys(SCENARIOS) as ScenarioId[]
  const out: RoomView[] = []
  for (const id of ids) out.push(await viewRoom(id, viewerPlayerId))
  return out
}

export async function claimSeat(
  scenarioId: ScenarioId,
  countryId: CountryId,
  playerId: string,
): Promise<{ ok: true; view: RoomView } | { ok: false; reason: string }> {
  const db = await getDb()
  const room = await ensureRoom(scenarioId)
  if (room.status === 'ended') return { ok: false, reason: 'Game already ended.' }
  // Player can hold at most one seat per scenario room.
  for (const [cid, pid] of Object.entries(room.seats)) {
    if (pid === playerId && cid !== countryId) return { ok: false, reason: 'You already hold a seat in this scenario.' }
  }
  if (!(countryId in room.seats)) return { ok: false, reason: 'No such seat.' }
  if (room.seats[countryId] && room.seats[countryId] !== playerId) {
    return { ok: false, reason: 'Seat already taken.' }
  }
  room.seats[countryId] = playerId
  room.version += 1
  const allFilled = Object.values(room.seats).every((p) => p !== null)
  if (allFilled && room.status === 'lobby') {
    room.status = 'in-progress'
    const seed = Math.floor(Math.random() * 1_000_000_000)
    room.gameState = setupGame(scenarioId, seed)
  }
  await db.rooms.upsert(room)
  broadcast(scenarioId, { version: room.version, status: room.status })
  return { ok: true, view: await viewRoom(scenarioId, playerId) }
}

export async function leaveSeat(scenarioId: ScenarioId, playerId: string): Promise<RoomView> {
  const db = await getDb()
  const room = await ensureRoom(scenarioId)
  let changed = false
  for (const [cid, pid] of Object.entries(room.seats)) {
    if (pid === playerId) {
      room.seats[cid] = null
      changed = true
    }
  }
  if (changed) {
    room.version += 1
    const allEmpty = Object.values(room.seats).every((p) => p === null)
    if (allEmpty && room.status !== 'lobby') {
      room.status = 'ended'
      room.endedAt = new Date()
    }
    await db.rooms.upsert(room)
    broadcast(scenarioId, { version: room.version, status: room.status })
  }
  return viewRoom(scenarioId, playerId)
}

export async function getGameState(scenarioId: ScenarioId): Promise<GameState | null> {
  const room = await ensureRoom(scenarioId)
  return room.gameState
}

export async function dispatchAction(
  scenarioId: ScenarioId,
  playerId: string,
  action: Action,
): Promise<{ ok: true; state: GameState } | { ok: false; reason: string }> {
  const db = await getDb()
  const room = await ensureRoom(scenarioId)
  if (room.status !== 'in-progress' || !room.gameState) {
    return { ok: false, reason: 'Game not in progress.' }
  }
  // Resolve which country this player owns.
  const ownedSeat = (Object.entries(room.seats).find(([, pid]) => pid === playerId)?.[0] ?? null) as
    | CountryId
    | null
  if (!ownedSeat) return { ok: false, reason: 'You do not hold a seat in this game.' }

  // Authorize: the action must be performed by the seat the player owns.
  // Allowable exceptions: NEW_GAME (forbidden), DEBUG_* (allowed for any seat-holder
  // — playtest tooling), system actions like ADJOURN_CONVENTION / RESOLVE_CRISIS /
  // ADVANCE_ROUND / BEGIN_ESCALATION are room-wide and any seat-holder may trigger.
  const restricted = (a: Action): CountryId | null => {
    if ('proposer' in a) return (a as { proposer: CountryId }).proposer
    if ('from' in a) return (a as { from: CountryId }).from
    return null
  }
  if (action.type === 'NEW_GAME') return { ok: false, reason: 'Cannot start a new game from inside a room.' }
  const required = restricted(action)
  if (required && required !== ownedSeat) {
    return { ok: false, reason: `Only the ${required} delegate may take that action.` }
  }
  let next: GameState
  try {
    next = reduce(room.gameState, action)
  } catch (err) {
    return { ok: false, reason: (err as Error).message }
  }
  room.gameState = next
  room.version += 1
  if (next.phase === 'ended') {
    room.status = 'ended'
    room.endedAt = new Date()
  }
  await db.rooms.upsert(room)
  broadcast(scenarioId, { version: room.version, status: room.status })
  return { ok: true, state: next }
}
