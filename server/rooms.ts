import { randomUUID } from 'node:crypto'
import { reduce } from '../src/game/reducer'
import { SCENARIOS } from '../src/game/scenarios/scenario-0'
import { setupGame } from '../src/game/setup'
import { isCurrentRulesState, redactGameState } from '../src/game/view'
import type { Action, CountryId, GameState, GameView, ScenarioId } from '../src/game/types'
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

function emptySeats(scenarioId: ScenarioId): Record<string, string | null> {
  return Object.fromEntries(SCENARIOS[scenarioId].countries.map((countryId) => [countryId, null]))
}

async function normalizeRoom(room: RoomRecord): Promise<RoomRecord> {
  if (!room.gameState || isCurrentRulesState(room.gameState)) return room

  const reset: RoomRecord = {
    ...room,
    status: 'lobby',
    seats: emptySeats(room.scenarioId),
    gameState: null,
    version: room.version + 1,
    endedAt: null,
  }
  const db = await getDb()
  await db.rooms.upsert(reset)
  broadcast(room.scenarioId, { version: reset.version, status: reset.status })
  return reset
}

async function ensureRoom(scenarioId: ScenarioId): Promise<RoomRecord> {
  const db = await getDb()
  const existing = await db.rooms.findByScenario(scenarioId)
  if (existing) return normalizeRoom(existing)

  const room: RoomRecord = {
    _id: randomUUID(),
    scenarioId,
    status: 'lobby',
    seats: emptySeats(scenarioId),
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
  const player = await db.players.findById(playerId)
  return player?.name ?? null
}

function ownedSeat(room: RoomRecord, playerId: string | null): CountryId | null {
  if (!playerId) return null
  return (Object.entries(room.seats).find(([, occupant]) => occupant === playerId)?.[0] ?? null) as CountryId | null
}

export async function viewRoom(scenarioId: ScenarioId, viewerPlayerId: string | null): Promise<RoomView> {
  const room = await ensureRoom(scenarioId)
  const scenario = SCENARIOS[scenarioId]
  const seats: SeatView[] = []

  for (const countryId of scenario.countries) {
    const playerId = room.seats[countryId] ?? null
    const countryName = countryId === 'aravell' ? 'Aravell' : 'Tomerin'
    seats.push({
      countryId,
      countryName,
      playerId,
      playerName: await resolvePlayerName(playerId),
      isYou: !!viewerPlayerId && playerId === viewerPlayerId,
    })
  }

  const full = seats.every((seat) => seat.playerId !== null)
  return {
    roomId: room._id,
    scenarioId,
    scenarioName: scenario.name,
    status: room.status,
    seats,
    full,
    yourSeat: ownedSeat(room, viewerPlayerId),
    briefing: scenario.briefing,
  }
}

export async function listScenarios(viewerPlayerId: string | null): Promise<RoomView[]> {
  const ids = Object.keys(SCENARIOS) as ScenarioId[]
  const rooms: RoomView[] = []
  for (const scenarioId of ids) rooms.push(await viewRoom(scenarioId, viewerPlayerId))
  return rooms
}

export async function claimSeat(
  scenarioId: ScenarioId,
  countryId: CountryId,
  playerId: string,
): Promise<{ ok: true; view: RoomView } | { ok: false; reason: string }> {
  const db = await getDb()
  const room = await ensureRoom(scenarioId)
  if (room.status === 'ended') return { ok: false, reason: 'Game already ended.' }
  if (!(countryId in room.seats)) return { ok: false, reason: 'No such seat.' }

  for (const [seat, occupant] of Object.entries(room.seats)) {
    if (occupant === playerId && seat !== countryId) {
      return { ok: false, reason: 'You already hold a seat in this scenario.' }
    }
  }
  if (room.seats[countryId] && room.seats[countryId] !== playerId) {
    return { ok: false, reason: 'Seat already taken.' }
  }

  room.seats[countryId] = playerId
  room.version += 1
  if (Object.values(room.seats).every(Boolean) && room.status === 'lobby') {
    room.status = 'in-progress'
    room.gameState = setupGame(scenarioId, Math.floor(Math.random() * 1_000_000_000))
  }

  await db.rooms.upsert(room)
  broadcast(scenarioId, { version: room.version, status: room.status })
  return { ok: true, view: await viewRoom(scenarioId, playerId) }
}

export async function leaveSeat(scenarioId: ScenarioId, playerId: string): Promise<RoomView> {
  const db = await getDb()
  const room = await ensureRoom(scenarioId)
  let changed = false

  for (const [seat, occupant] of Object.entries(room.seats)) {
    if (occupant === playerId) {
      room.seats[seat] = null
      changed = true
    }
  }

  if (changed) {
    room.version += 1
    if (Object.values(room.seats).every((occupant) => occupant === null) && room.status !== 'lobby') {
      room.status = 'ended'
      room.endedAt = new Date()
    }
    await db.rooms.upsert(room)
    broadcast(scenarioId, { version: room.version, status: room.status })
  }

  return viewRoom(scenarioId, playerId)
}

export async function getGameState(scenarioId: ScenarioId, viewerPlayerId: string | null): Promise<GameView | null> {
  const room = await ensureRoom(scenarioId)
  if (!room.gameState || !isCurrentRulesState(room.gameState)) return null
  return redactGameState(room.gameState, ownedSeat(room, viewerPlayerId))
}

function actionCountry(action: Action): CountryId | null {
  if ('country' in action) return action.country
  return null
}

export async function dispatchAction(
  scenarioId: ScenarioId,
  playerId: string,
  action: Action,
): Promise<{ ok: true; state: GameView } | { ok: false; reason: string }> {
  const db = await getDb()
  const room = await ensureRoom(scenarioId)
  if (room.status !== 'in-progress' || !room.gameState || !isCurrentRulesState(room.gameState)) {
    return { ok: false, reason: 'Game not in progress.' }
  }

  const seat = ownedSeat(room, playerId)
  if (!seat) return { ok: false, reason: 'You do not hold a seat in this game.' }

  if (action.type === 'NEW_GAME') return { ok: false, reason: 'Cannot start a new game from inside a room.' }
  const requiredSeat = actionCountry(action)
  if (requiredSeat && requiredSeat !== seat && !action.type.startsWith('DEBUG_')) {
    return { ok: false, reason: `Only the ${requiredSeat} delegate may take that action.` }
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
  return { ok: true, state: redactGameState(next, seat) }
}
