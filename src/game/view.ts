import { canRevealTreatyToken } from './conditions'
import { getEventCard } from './scenarios/scenario-0'
import type { ConditionKind, CountryId, CountryView, GameState, GameView } from './types'

function visibleConditions(state: GameState, viewer: CountryId | null, countryId: CountryId): ConditionKind[] {
  if (!viewer) return []
  if (viewer === countryId) return ['win', 'lose']
  return state.countries[countryId].revealedConditions[viewer] ?? []
}

export function redactGameState(state: GameState, viewer: CountryId | null): GameView {
  const countries = Object.fromEntries(
    state.countryOrder.map((countryId) => {
      const country = state.countries[countryId]
      const visible = visibleConditions(state, viewer, countryId)
      const view: CountryView = {
        id: country.id,
        name: country.name,
        subtitle: country.subtitle,
        publicPressure: country.publicPressure,
        resources: { ...country.resources },
        civilianPopulation: country.civilianPopulation,
        military: country.military,
        treatyTokenRevealed: country.treatyTokenRevealed,
        revealedToViewer: visible,
        canRevealTreatyToken: canRevealTreatyToken(state, countryId),
      }
      if (visible.includes('win')) view.hiddenWin = country.hiddenWin
      if (visible.includes('lose')) view.hiddenLose = country.hiddenLose
      return [countryId, view]
    }),
  ) as GameView['countries']

  return {
    ...state,
    countries,
    hand: viewer ? state.hands[viewer].map((cardId) => getEventCard(cardId)) : [],
    viewerCountry: viewer,
  }
}

export function isCurrentRulesState(state: unknown): state is GameState {
  return (
    typeof state === 'object' &&
    state !== null &&
    'rulesVersion' in state &&
    (state as { rulesVersion?: unknown }).rulesVersion === 'v1.0'
  )
}
