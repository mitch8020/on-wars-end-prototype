import { useSyncExternalStore } from 'react'
import { api } from '../api/client'
import type { RoomView } from '../api/client'
import { setupGame } from '../game/setup'
import { redactGameState } from '../game/view'
import type { Action, GameView, ScenarioId } from '../game/types'

type Listener = () => void
type Status = 'idle' | 'loading' | 'ready' | 'error'

type Slice = {
  scenarioId: ScenarioId
  status: Status
  state: GameView
  room: RoomView | null
  error: string | null
}

function placeholderState(scenarioId: ScenarioId): GameView {
  return redactGameState(setupGame(scenarioId, 0), null)
}

let slice: Slice = {
  scenarioId: 'cold-border',
  status: 'idle',
  state: placeholderState('cold-border'),
  room: null,
  error: null,
}

const listeners = new Set<Listener>()
let unsubscribeSse: (() => void) | null = null

function emit() {
  for (const listener of listeners) listener()
}

async function refetch() {
  try {
    const response = await api.getState(slice.scenarioId)
    slice = {
      ...slice,
      status: 'ready',
      state: response.state ?? placeholderState(slice.scenarioId),
      room: response.room,
      error: null,
    }
    emit()
  } catch (err) {
    slice = { ...slice, status: 'error', error: (err as Error).message }
    emit()
  }
}

export const gameStore = {
  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot() {
    return slice
  },
  async bind(scenarioId: ScenarioId) {
    if (unsubscribeSse) unsubscribeSse()
    slice = {
      scenarioId,
      status: 'loading',
      state: placeholderState(scenarioId),
      room: null,
      error: null,
    }
    emit()
    await refetch()
    unsubscribeSse = api.subscribe(scenarioId, () => {
      void refetch()
    })
  },
  unbind() {
    if (unsubscribeSse) {
      unsubscribeSse()
      unsubscribeSse = null
    }
  },
  async dispatch(action: Action) {
    try {
      const response = await api.dispatch(slice.scenarioId, action)
      slice = { ...slice, state: response.state, status: 'ready', error: null }
      emit()
    } catch (err) {
      slice = { ...slice, error: (err as Error).message }
      emit()
      throw err
    }
  },
}

export function useGameSlice(): Slice {
  return useSyncExternalStore(
    gameStore.subscribe,
    () => gameStore.getSnapshot(),
    () => gameStore.getSnapshot(),
  )
}

export function useGameState(): GameView {
  return useGameSlice().state
}
