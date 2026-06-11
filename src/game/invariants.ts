import { COUNTRY_IDS, RESOURCES } from './types'
import type { GameState } from './types'

export function runInvariants(state: GameState): GameState {
  for (const countryId of COUNTRY_IDS) {
    const country = state.countries[countryId]
    for (const resource of RESOURCES) {
      if (!Number.isFinite(country.resources[resource])) {
        throw new Error(`Invalid ${resource} value for ${country.name}.`)
      }
    }
  }
  return state
}
