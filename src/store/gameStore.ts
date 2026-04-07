import { useSyncExternalStore } from 'react'
import { reduce } from '../game/reducer'
import { setupGame } from '../game/setup'
import type { Action, GameState, ScenarioId } from '../game/types'

type Listener = () => void

type StoreState = {
  history: GameState[]
  cursor: number
  actionLog: Action[]
}

let _state: StoreState = init('cold-border', 1)
let _meta = computeMeta()
const listeners = new Set<Listener>()

function computeMeta() {
  return {
    canUndo: _state.cursor > 0,
    canRedo: _state.cursor < _state.history.length - 1,
    log: _state.actionLog,
  }
}

function init(scenarioId: ScenarioId, seed: number): StoreState {
  return { history: [setupGame(scenarioId, seed)], cursor: 0, actionLog: [] }
}

function emit() {
  _meta = computeMeta()
  for (const l of listeners) l()
}

export const gameStore = {
  subscribe(l: Listener) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  getState(): GameState {
    return _state.history[_state.cursor]!
  },
  getMeta() {
    return _meta
  },
  dispatch(action: Action) {
    try {
      const current = _state.history[_state.cursor]!
      const next = reduce(current, action)
      const trimmed = _state.history.slice(0, _state.cursor + 1)
      _state = {
        history: [...trimmed, next],
        cursor: trimmed.length,
        actionLog: [..._state.actionLog, action],
      }
      emit()
    } catch (err) {
      console.warn('[gameStore] dispatch failed:', (err as Error).message)
      throw err
    }
  },
  undo() {
    if (_state.cursor > 0) {
      _state = { ..._state, cursor: _state.cursor - 1 }
      emit()
    }
  },
  redo() {
    if (_state.cursor < _state.history.length - 1) {
      _state = { ..._state, cursor: _state.cursor + 1 }
      emit()
    }
  },
  newGame(scenarioId: ScenarioId, seed: number) {
    _state = init(scenarioId, seed)
    emit()
  },
  loadState(state: GameState) {
    _state = { history: [state], cursor: 0, actionLog: [] }
    emit()
  },
  exportState(): string {
    return JSON.stringify(_state.history[_state.cursor], null, 2)
  },
  exportLog(): string {
    return JSON.stringify(_state.actionLog, null, 2)
  },
  replay(actions: Action[], scenarioId: ScenarioId, seed: number) {
    let s = setupGame(scenarioId, seed)
    for (const a of actions) s = reduce(s, a)
    _state = { history: [s], cursor: 0, actionLog: [...actions] }
    emit()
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
