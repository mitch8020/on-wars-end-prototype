import type { CountryId, GameState } from './types'

export function getCountry(state: GameState, countryId: CountryId) {
  return state.countries[countryId]
}
