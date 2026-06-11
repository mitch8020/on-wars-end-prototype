import { makeRng } from './rng'
import {
  COUNTRY_DEFINITIONS,
  SCENARIOS,
  buildColdBorderDisasterDeckManifest,
  buildEventDeckManifest,
  getGlobalDisasterCard,
} from './scenarios/scenario-0'
import { RULES_VERSION, emptyResourceBag } from './types'
import type { CountryId, CountryState, GameState, ScenarioId } from './types'

function cloneCountry(country: CountryState): CountryState {
  return {
    ...country,
    resources: { ...country.resources },
    revealedConditions: {},
  }
}

function drawCards(deck: string[], count: number): { deck: string[]; cards: string[] } {
  return {
    deck: deck.slice(count),
    cards: deck.slice(0, count),
  }
}

export function setupGame(scenarioId: ScenarioId, seed: number): GameState {
  const scenario = SCENARIOS[scenarioId]
  const rng = makeRng(seed)
  const eventDeck = rng.shuffle(buildEventDeckManifest())
  const disasterDeck = rng.shuffle(buildColdBorderDisasterDeckManifest())
  const countries = Object.fromEntries(
    scenario.countries.map((countryId) => [countryId, cloneCountry(COUNTRY_DEFINITIONS[countryId])]),
  ) as Record<CountryId, CountryState>

  let nextEventDeck = eventDeck
  const hands = {} as Record<CountryId, string[]>
  for (const countryId of scenario.countries) {
    const draw = drawCards(nextEventDeck, 5)
    nextEventDeck = draw.deck
    hands[countryId] = draw.cards
  }

  const [currentDisasterId, ...nextDisasterDeck] = disasterDeck
  if (!currentDisasterId) throw new Error('Scenario 0 requires at least one Global Disaster card.')

  return {
    rulesVersion: RULES_VERSION,
    scenarioId,
    seed,
    rngState: rng.state(),
    round: 1,
    maxRounds: scenario.maxRounds,
    phase: 'maintenance',
    firstPlayer: scenario.firstPlayer,
    activeCountry: scenario.firstPlayer,
    countryOrder: [...scenario.countries],
    countries,
    refugeePool: scenario.startingRefugeePool,
    globalUnrest: scenario.startingGlobalUnrest,
    eventDeck: nextEventDeck,
    eventDiscard: [],
    hands,
    globalDisasterDeck: nextDisasterDeck,
    globalDisasterDiscard: [],
    currentDisaster: getGlobalDisasterCard(currentDisasterId),
    maintenanceTurnsTaken: { aravell: 0, tomerin: 0 },
    resolutionContributions: {},
    negotiationStep: null,
    negotiationNeeds: {},
    negotiationOffers: {},
    negotiationClaims: {},
    collectivePool: emptyResourceBag(),
    ending: null,
    log: [
      {
        index: 0,
        round: 1,
        phase: 'maintenance',
        summary: `${scenario.name} begins. ${getGlobalDisasterCard(currentDisasterId).title} is revealed.`,
      },
    ],
  }
}

export function startNextRound(previous: GameState): GameState {
  const scenario = SCENARIOS[previous.scenarioId]
  const nextRound = previous.round + 1
  const nextFirstPlayer = previous.countryOrder[(previous.countryOrder.indexOf(previous.firstPlayer) + 1) % previous.countryOrder.length]

  let eventDeck = [...previous.eventDeck]
  const eventDiscard = [...previous.eventDiscard]
  const hands = {} as Record<CountryId, string[]>
  for (const countryId of previous.countryOrder) {
    if (eventDeck.length < 5) {
      eventDeck = [...eventDeck, ...eventDiscard]
      eventDiscard.length = 0
    }
    const draw = drawCards(eventDeck, 5)
    eventDeck = draw.deck
    hands[countryId] = draw.cards
  }

  const [currentDisasterId, ...globalDisasterDeck] = previous.globalDisasterDeck
  if (!currentDisasterId) throw new Error('No Global Disaster cards remain for the next round.')

  return {
    ...previous,
    round: nextRound,
    phase: 'maintenance',
    firstPlayer: nextFirstPlayer,
    activeCountry: nextFirstPlayer,
    eventDeck,
    eventDiscard,
    hands,
    globalDisasterDeck,
    globalDisasterDiscard: previous.currentDisaster
      ? [...previous.globalDisasterDiscard, previous.currentDisaster.id]
      : previous.globalDisasterDiscard,
    currentDisaster: getGlobalDisasterCard(currentDisasterId),
    maintenanceTurnsTaken: { aravell: 0, tomerin: 0 },
    resolutionContributions: {},
    negotiationStep: null,
    negotiationNeeds: {},
    negotiationOffers: {},
    negotiationClaims: {},
    collectivePool: emptyResourceBag(),
    log: [
      ...previous.log,
      {
        index: previous.log.length,
        round: nextRound,
        phase: 'maintenance',
        summary: `Round ${nextRound} begins. ${getGlobalDisasterCard(currentDisasterId).title} is revealed.`,
      },
    ],
  }
}
