// Client-side API helpers. All requests carry credentials so the
// httpOnly identity cookie is sent.
import type { Action, CountryId, GameState, ScenarioId } from '../game/types'

export type Identity = { id: string; name: string }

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

const j = { 'Content-Type': 'application/json' } as const

async function req<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { credentials: 'same-origin', ...init })
  if (!res.ok) {
    let msg = res.statusText
    try {
      const body = (await res.json()) as { error?: string }
      if (body.error) msg = body.error
    } catch {
      /* ignored */
    }
    throw new Error(msg)
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export const api = {
  async getIdentity(): Promise<Identity | null> {
    try {
      return await req<Identity>('/api/identity')
    } catch {
      return null
    }
  },
  createIdentity(name: string) {
    return req<Identity>('/api/identity', { method: 'POST', headers: j, body: JSON.stringify({ name }) })
  },
  listLobby() {
    return req<RoomView[]>('/api/lobby')
  },
  getRoom(scenarioId: ScenarioId) {
    return req<RoomView>(`/api/scenarios/${scenarioId}/room`)
  },
  claimSeat(scenarioId: ScenarioId, seat: CountryId) {
    return req<RoomView>(`/api/scenarios/${scenarioId}/claim`, {
      method: 'POST',
      headers: j,
      body: JSON.stringify({ seat }),
    })
  },
  leaveSeat(scenarioId: ScenarioId) {
    return req<RoomView>(`/api/scenarios/${scenarioId}/leave`, { method: 'POST' })
  },
  getState(scenarioId: ScenarioId) {
    return req<{ state: GameState | null; room: RoomView }>(`/api/scenarios/${scenarioId}/state`)
  },
  dispatch(scenarioId: ScenarioId, action: Action) {
    return req<{ state: GameState }>(`/api/scenarios/${scenarioId}/dispatch`, {
      method: 'POST',
      headers: j,
      body: JSON.stringify({ action }),
    })
  },
  subscribe(scenarioId: ScenarioId, onChange: () => void): () => void {
    if (typeof EventSource === 'undefined') return () => {}
    const es = new EventSource(`/api/events/${scenarioId}`)
    es.onmessage = () => onChange()
    es.onerror = () => {
      // Browser auto-reconnects; trigger a refetch on every reconnect.
      onChange()
    }
    return () => es.close()
  },
}
