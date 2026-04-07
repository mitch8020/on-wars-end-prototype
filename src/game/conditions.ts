import { SCENARIOS } from './scenarios/scenario-0'
import { getCountry } from './lookups'
import type { CountryState, Ending, GameState } from './types'

export function checkRedLine(country: CountryState): { triggered: boolean; reason: string } {
  if (country.redLineCrossed) return { triggered: true, reason: country.redLineCrossedReason ?? 'Red line crossed' }
  switch (country.redLine.kind) {
    case 'oil-zero':
      if (country.resources.oil <= 0)
        return { triggered: true, reason: `${country.name}'s fuel reserves collapsed` }
      break
    case 'unrest-at-least-5':
      if (country.unrest >= 5)
        return { triggered: true, reason: `${country.name}'s coalition fell to street unrest` }
      break
    case 'casualties-at-least-6':
      if (country.casualties >= 6) return { triggered: true, reason: `${country.name}'s casualty count crossed the line` }
      break
    case 'capital-zero':
      if (country.resources.capital <= 0) return { triggered: true, reason: `${country.name}'s treasury collapsed` }
      break
    case 'eastern-provinces-fall':
      break
  }
  return { triggered: false, reason: '' }
}

export function checkAndApplyRedLines(state: GameState): GameState {
  const next: GameState = { ...state, countries: { ...state.countries } }
  for (const id of next.countryIds) {
    const c = getCountry(next, id)
    if (c.redLineCrossed) continue
    const r = checkRedLine(c)
    if (r.triggered) {
      next.countries[id] = { ...c, redLineCrossed: true, redLineCrossedReason: r.reason }
    }
  }
  return next
}

// Shared conditions for The Cold Border:
// 1. Ceasefire signed by both belligerents
// 2. Refugee Corridor holds >= 3 humanitarian markers (and is open)
// 3. Each country's casualties <= 4
// 4. No country's capital is 0
export type SharedStatus = {
  ceasefireSigned: boolean
  humanitarianMet: boolean
  casualtiesOk: boolean
  capitalsOk: boolean
  allMet: boolean
}

export function checkSharedConditions(state: GameState): SharedStatus {
  const scenario = SCENARIOS[state.scenarioId]
  const ceasefireSigned = scenario.belligerents.every((pair) =>
    state.treaties.some(
      (t) =>
        t.status === 'binding' &&
        t.terms.some((term) => term.kind === 'ceasefire' && pair.every((p) => term.parties.includes(p))),
    ),
  )
  const humanitarianMet = state.refugeeCorridorOpen && state.humanitarianCorridor >= scenario.humanitarianFloor
  const casualtiesOk = state.countryIds.every((id) => getCountry(state, id).casualties <= scenario.casualtyMax)
  const capitalsOk = state.countryIds.every((id) => getCountry(state, id).resources.capital >= 1)
  return {
    ceasefireSigned,
    humanitarianMet,
    casualtiesOk,
    capitalsOk,
    allMet: ceasefireSigned && humanitarianMet && casualtiesOk && capitalsOk,
  }
}

// Resolve the game-end state. Returns a non-null Ending if the game should end now.
export function resolveEnding(state: GameState): Ending | null {
  const scenario = SCENARIOS[state.scenarioId]

  // Defeat: winter clock meets escalation
  if (state.winterClock <= state.escalation) {
    return { result: 'defeat', reason: 'Winter closed the pass.', epilogueId: 'defeat-winter' }
  }
  // Defeat: any capital at 0
  for (const id of state.countryIds) {
    const country = getCountry(state, id)
    if (country.resources.capital <= 0) {
      return {
        result: 'defeat',
        reason: `${country.name}'s treasury collapsed.`,
        epilogueId: 'defeat-capital',
      }
    }
  }
  // Defeat: all treaty tokens spent and no ceasefire
  const allTokensSpent = state.countryIds.every((id) => getCountry(state, id).treatyTokens === 0)
  const shared = checkSharedConditions(state)
  if (allTokensSpent && !shared.ceasefireSigned) {
    return { result: 'defeat', reason: 'No more seals. No ceasefire.', epilogueId: 'defeat-tokens' }
  }
  // Defeat: round limit
  if (state.round > scenario.maxRounds) {
    if (shared.allMet) {
      // Fall through to victory check
    } else {
      return { result: 'defeat', reason: 'The clock ran out.', epilogueId: 'defeat-rounds' }
    }
  }

  // If end-of-game has been declared (Call the Vote passed) or rounds finished:
  const gameOverByVote = state.callTheVotePassed
  const gameOverByRounds = state.round > scenario.maxRounds
  if (!gameOverByVote && !gameOverByRounds) return null

  // Victory checks
  if (shared.allMet) {
    const anyRedLine = state.countryIds.some((id) => getCountry(state, id).redLineCrossed)
    if (anyRedLine) {
      const redLineCountryId = state.countryIds.find((id) => getCountry(state, id).redLineCrossed)
      if (!redLineCountryId) {
        throw new Error('Shared conditions reported a crossed red line but no country was marked.')
      }

      const redLineCountry = getCountry(state, redLineCountryId)
      return {
        result: 'stalemate',
        reason: redLineCountry.redLineCrossedReason ?? 'A red line was crossed.',
        epilogueId: 'stalemate',
      }
    }
    return { result: 'victory', reason: 'The room held. The country held.', epilogueId: 'victory' }
  }

  // Partial: ceasefire signed but corridor never opened / floor unmet
  if (shared.ceasefireSigned && !shared.humanitarianMet) {
    return {
      result: 'partial',
      reason: 'Ceasefire signed; the refugee corridor never met its floor.',
      epilogueId: 'partial-no-corridor',
    }
  }

  return { result: 'defeat', reason: 'Shared conditions unmet.', epilogueId: 'defeat-rounds' }
}
