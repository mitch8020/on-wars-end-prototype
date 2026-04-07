import { COUNTRIES } from './scenarios/countries'
import { SCENARIOS } from './scenarios/scenario-0'
import type { CountryId, CountryState, GameState, ScenarioId } from './types'
import { makeRng } from './rng'

export function setupGame(scenarioId: ScenarioId, seed: number): GameState {
  const scenario = SCENARIOS[scenarioId]
  if (!scenario) throw new Error(`Unknown scenario: ${scenarioId}`)

  const rng = makeRng(seed)

  const countries: Record<string, CountryState> = {}
  for (const id of scenario.countries) {
    const def = COUNTRIES[id]
    if (!def) throw new Error(`Country not defined: ${id}`)
    countries[id] = {
      id: def.id,
      name: def.name,
      flavor: def.flavor,
      resources: { ...def.resources },
      unrest: def.unrest,
      casualties: def.casualties,
      military: def.military,
      treatyTokens: scenario.treatyTokensPer,
      walkedOut: false,
      maintenanceActionsTaken: 0,
      maintenanceDone: false,
      specialAssetUsedThisRound: false,
      redLine: def.redLine,
      redLineCrossed: false,
      pendingIncome: [],
      pendingCasualtyReduction: 0,
    }
  }

  // First Delegate is the first country in scenario order; UI may swap.
  const firstDelegate = scenario.countries[0]!

  return {
    scenarioId,
    seed,
    rngState: rng.state(),
    round: 1,
    maxRounds: scenario.maxRounds,
    phase: 'convention',
    firstDelegate,
    activeDelegate: firstDelegate,
    delegateOrder: [...scenario.countries],
    sessionTrack: scenario.sessionPerRound,
    sessionMax: scenario.sessionPerRound,
    consecutiveYields: 0,
    pendingOffer: null,
    pendingMotion: null,
    escalation: scenario.startingEscalation,
    winterClock: scenario.startingWinterClock,
    humanitarianCorridor: 0,
    refugeeCorridorOpen: false,
    callTheVotePassed: false,
    countries: countries as Record<CountryId, CountryState>,
    countryIds: [...scenario.countries],
    treaties: [],
    brokenTreaties: [],
    crisisDeck: [...scenario.crisisDeckIds],
    crisisDiscard: [],
    provocationDeck: [...scenario.provocationDeckIds],
    provocationDiscard: [],
    provocationsOpen: false,
    twistEnvelopeOpened: false,
    log: [],
    ending: null,
    nextId: 1,
  }
}
