import type { GameState } from './types'

export function runInvariants(state: GameState): GameState {
  for (const id of state.countryIds) {
    const c = state.countries[id]
    if (!c) throw new Error(`Invariant: missing country ${id}`)
    for (const [k, v] of Object.entries(c.resources)) {
      if (v < 0) throw new Error(`Invariant: ${id} has negative ${k} (${v})`)
    }
    if (c.unrest < 0) throw new Error(`Invariant: ${id} negative unrest`)
    if (c.casualties < 0) throw new Error(`Invariant: ${id} negative casualties`)
    if (c.military < 0) throw new Error(`Invariant: ${id} negative military`)
    if (c.treatyTokens < 0) throw new Error(`Invariant: ${id} negative treaty tokens`)
  }
  if (!['setup', 'convention', 'maintenance', 'escalation', 'ended'].includes(state.phase))
    throw new Error(`Invariant: bad phase ${state.phase}`)
  if (state.sessionTrack < 0) throw new Error('Invariant: negative session track')
  return state
}
