// Online game store. Subscribes to a server-side room via SSE, refetches
// the authoritative GameState on every change notification, and dispatches
// actions through the API. The UI keeps the same `useGameState` /
// `gameStore.dispatch(action)` shape it had under hotseat — only the
// underlying transport changed.
import { useSyncExternalStore } from 'react'
import { api } from '../api/client'
import type { RoomView } from '../api/client'
import { setupGame } from '../game/setup'
import type { Action, GameState, ScenarioId } from '../game/types'

type Listener = () => void

type Status = 'idle' | 'loading' | 'ready' | 'error'

type Slice = {
  scenarioId: ScenarioId
  status: Status
  state: GameState
  room: RoomView | null
  error: string | null
}

// A safe placeholder so components can call useGameState() before bind().
function placeholderState(scenarioId: ScenarioId): GameState {
  return setupGame(scenarioId, 0)
}

let _slice: Slice = {
  scenarioId: 'cold-border',
  status: 'idle',
  state: placeholderState('cold-border'),
  room: null,
  error: null,
}

const listeners = new Set<Listener>()
let _meta = computeMeta()
let _unsubscribeSse: (() => void) | null = null

function computeMeta() {
  return {
    canUndo: false,
    canRedo: false,
    log: _slice.state.log,
    status: _slice.status,
    room: _slice.room,
    error: _slice.error,
  }
}

function emit() {
  _meta = computeMeta()
  for (const l of listeners) l()
}

async function refetch() {
  try {
    const r = await api.getState(_slice.scenarioId)
    _slice = {
      ..._slice,
      status: 'ready',
      state: r.state ?? placeholderState(_slice.scenarioId),
      room: r.room,
      error: null,
    }
    emit()
  } catch (err) {
    _slice = { ..._slice, status: 'error', error: (err as Error).message }
    emit()
  }
}

export const gameStore = {
  subscribe(l: Listener) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  getState(): GameState {
    return _slice.state
  },
  getMeta() {
    return _meta
  },
  async bind(scenarioId: ScenarioId) {
    if (_unsubscribeSse) _unsubscribeSse()
    _slice = {
      scenarioId,
      status: 'loading',
      state: placeholderState(scenarioId),
      room: null,
      error: null,
    }
    emit()
    await refetch()
    _unsubscribeSse = api.subscribe(scenarioId, () => {
      void refetch()
    })
  },
  unbind() {
    if (_unsubscribeSse) {
      _unsubscribeSse()
      _unsubscribeSse = null
    }
  },
  async dispatch(action: Action) {
    try {
      const r = await api.dispatch(_slice.scenarioId, action)
      _slice = { ..._slice, state: r.state, status: 'ready', error: null }
      emit()
    } catch (err) {
      _slice = { ..._slice, error: (err as Error).message }
      emit()
      throw err
    }
  },
  // Server-mode no-ops kept so the debug panel still type-checks.
  undo() {
    /* not supported in online mode */
  },
  redo() {
    /* not supported in online mode */
  },
  newGame() {
    /* games start by claiming all seats */
  },
  loadState() {
    /* not supported in online mode */
  },
  exportState(): string {
    return JSON.stringify(_slice.state, null, 2)
  },
  exportLog(): string {
    return JSON.stringify(_slice.state.log, null, 2)
  },
}

export function useGameState(): GameState {
  return useSyncExternalStore(
    gameStore.subscribe,
    () => gameStore.getState(),
    () => gameStore.getState(),
  )
}

export function useGameMeta() {
  return useSyncExternalStore(
    gameStore.subscribe,
    () => gameStore.getMeta(),
    () => gameStore.getMeta(),
  )
}
