import { SCENARIOS } from './scenarios/scenario-0'
import type { Ending, GameState } from './types'

export const UNREST_MILITARY_MODIFIERS: Record<number, number> = {
  0: -3,
  1: -2,
  2: -1,
  3: 0,
  4: 1,
  5: 2,
  6: 3,
  7: 4,
}

export function getMilitaryLossRequirement(state: Pick<GameState, 'scenarioId' | 'round' | 'globalUnrest'>): number {
  const scenario = SCENARIOS[state.scenarioId]
  const base = scenario.militaryLossBase[state.round]
  return Math.max(0, base + UNREST_MILITARY_MODIFIERS[state.globalUnrest])
}

export function canRevealTreatyToken(state: GameState, countryId: 'aravell' | 'tomerin'): boolean {
  const country = state.countries[countryId]
  if (country.treatyTokenRevealed) return false
  if (countryId === 'aravell') {
    return country.resources.oil >= 2 && country.resources.capital >= 2
  }
  return country.resources.wheat >= 3 && state.globalUnrest <= 4
}

export function getImmediateLoss(state: GameState): Ending | null {
  const scenario = SCENARIOS[state.scenarioId]
  for (const countryId of state.countryOrder) {
    const country = state.countries[countryId]
    if (country.civilianPopulation <= 0) {
      return {
        result: 'defeat',
        reason: `${country.name} reached 0 Civilian Population.`,
        epilogue: scenario.endings.collapse,
      }
    }
    if (country.military <= 0) {
      return {
        result: 'defeat',
        reason: `${country.name} reached 0 Military.`,
        epilogue: scenario.endings.collapse,
      }
    }
  }

  if (state.refugeePool > 10) {
    return {
      result: 'defeat',
      reason: 'The Refugee Pool went above 10.',
      epilogue: scenario.endings.collapse,
    }
  }
  if (state.globalUnrest >= 7) {
    return {
      result: 'defeat',
      reason: 'Global Unrest reached the end of the track.',
      epilogue: scenario.endings.collapse,
    }
  }
  if (state.countries.aravell.resources.oil <= 0) {
    return {
      result: 'defeat',
      reason: "Aravell's Oil reached 0.",
      epilogue: scenario.endings.collapse,
    }
  }
  if (state.globalUnrest >= 6) {
    return {
      result: 'defeat',
      reason: "Tomerin's hidden lose condition was triggered by Global Unrest reaching 6.",
      epilogue: scenario.endings.collapse,
    }
  }
  return null
}

export function getVictory(state: GameState): Ending | null {
  const allTreatyTokensRevealed = state.countryOrder.every((countryId) => state.countries[countryId].treatyTokenRevealed)
  if (!allTreatyTokensRevealed) return null
  const immediateLoss = getImmediateLoss(state)
  if (immediateLoss) return immediateLoss
  return {
    result: 'victory',
    reason: 'Both countries revealed their Treaty Tokens during the Need Step.',
    epilogue: SCENARIOS[state.scenarioId].endings.victory,
  }
}

export function getFinalRoundLoss(state: GameState): Ending | null {
  if (state.round < state.maxRounds) return null
  if (state.countryOrder.every((countryId) => state.countries[countryId].treatyTokenRevealed)) return null
  return {
    result: 'defeat',
    reason: 'Round 6 ended before both Treaty Tokens were revealed.',
    epilogue: SCENARIOS[state.scenarioId].endings.finalRound,
  }
}
