import type { CountryId, CountryState, GameState } from './types'

export function getCountry(
  state: Pick<GameState, 'countries'>,
  countryId: CountryId,
): CountryState {
  const country = state.countries[countryId]
  if (!country) throw new Error(`Missing country state: ${countryId}`)
  return country
}
