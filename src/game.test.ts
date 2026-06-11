import { describe, expect, it } from 'vitest'
import { getMilitaryLossRequirement, reduce, setupGame } from './game'
import { buildEventDeckManifest } from './game/scenarios/scenario-0'
import { emptyResourceBag } from './game/types'
import { redactGameState } from './game/view'
import type { GameState, ResourceBag } from './game/types'

function bag(patch: Partial<ResourceBag>): ResourceBag {
  return { ...emptyResourceBag(), ...patch }
}

function forceCard(state: GameState, cardId: string): GameState {
  return {
    ...state,
    hands: {
      ...state.hands,
      [state.activeCountry]: [cardId, ...state.hands[state.activeCountry].filter((id) => id !== cardId)],
    },
  }
}

function skipTurn(state: GameState): GameState {
  const cardId = 'global-unrest-down'
  const next = state.hands[state.activeCountry].includes(cardId)
    ? state
    : {
        ...state,
        hands: { ...state.hands, [state.activeCountry]: [cardId, ...state.hands[state.activeCountry]] },
      }
  return reduce(next, {
    type: 'TAKE_MAINTENANCE_TURN',
    country: state.activeCountry,
    eventCardId: cardId,
    eventChoice: { kind: 'none' },
    maintenanceAction: { kind: 'skip' },
  })
}

function toResolution(state: GameState): GameState {
  let next = state
  while (next.phase === 'maintenance') next = skipTurn(next)
  return next
}

function submitZeroResolution(state: GameState): GameState {
  return reduce(state, {
    type: 'SUBMIT_RESOLUTION_CONTRIBUTION',
    country: state.activeCountry,
    militaryLoss: 0,
    disaster: { resources: emptyResourceBag(), civilianPopulation: 0, military: 0 },
  })
}

describe("On War's End v1 core", () => {
  it('sets up Scenario 0 with exact v1 values', () => {
    const state = setupGame('cold-border', 1)
    expect(state.rulesVersion).toBe('v1.0')
    expect(state.phase).toBe('maintenance')
    expect(state.round).toBe(1)
    expect(state.maxRounds).toBe(6)
    expect(state.firstPlayer).toBe('aravell')
    expect(state.refugeePool).toBe(4)
    expect(state.globalUnrest).toBe(3)
    expect(state.countries.aravell.resources).toEqual({ capital: 3, wheat: 4, steel: 3, oil: 1 })
    expect(state.countries.tomerin.resources).toEqual({ capital: 3, wheat: 1, steel: 2, oil: 4 })
    expect(state.countries.aravell.civilianPopulation).toBe(8)
    expect(state.countries.aravell.military).toBe(5)
    expect(state.hands.aravell.length).toBe(5)
    expect(state.hands.tomerin.length).toBe(5)
    expect(state.globalDisasterDeck.length).toBe(5)
  })

  it('defines the 60-card Event deck manifest', () => {
    expect(buildEventDeckManifest()).toHaveLength(60)
  })

  it('applies Maintenance actions from the v1 rulebook', () => {
    let state = setupGame('cold-border', 1)
    state = forceCard(state, 'global-unrest-down')
    state = reduce(state, {
      type: 'TAKE_MAINTENANCE_TURN',
      country: 'aravell',
      eventCardId: 'global-unrest-down',
      eventChoice: { kind: 'none' },
      maintenanceAction: { kind: 'invest', resource: 'oil' },
    })
    expect(state.globalUnrest).toBe(2)
    expect(state.countries.aravell.resources.capital).toBe(1)
    expect(state.countries.aravell.resources.oil).toBe(4)
  })

  it('upgrades any number of cubes and chains Upgrade 2 Resources', () => {
    let state = setupGame('cold-border', 1)
    state = forceCard(state, 'upgrade-2-resources')
    state = reduce(state, {
      type: 'TAKE_MAINTENANCE_TURN',
      country: 'aravell',
      eventCardId: 'upgrade-2-resources',
      eventChoice: {
        kind: 'upgrade',
        choices: [
          { from: 'wheat', amount: 4 },
          { from: 'steel', amount: 4 },
        ],
      },
      maintenanceAction: { kind: 'skip' },
    })
    expect(state.countries.aravell.resources.wheat).toBe(0)
    expect(state.countries.aravell.resources.steel).toBe(3)
    expect(state.countries.aravell.resources.oil).toBe(5)
  })

  it('calculates Military Loss Requirement modifiers for Global Unrest 0-7', () => {
    const expected = [0, 1, 2, 3, 4, 5, 6, 7]
      .map((globalUnrest) => getMilitaryLossRequirement({ scenarioId: 'cold-border', round: 1, globalUnrest }))
    expect(expected).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  it('fails Resolution when requirements are not met', () => {
    let state = toResolution(setupGame('cold-border', 1))
    state = submitZeroResolution(state)
    state = submitZeroResolution(state)
    expect(state.phase).toBe('ended')
    expect(state.ending?.reason).toContain('Resolution')
  })

  it('accepts Pandemic payments from Civilian Population and Military', () => {
    let state = setupGame('cold-border', 1)
    state = {
      ...toResolution(state),
      globalUnrest: 3,
      currentDisaster: { id: 'pandemic', title: 'Pandemic', kind: 'pandemic', requirement: 8, text: '' },
    }
    state = reduce(state, {
      type: 'SUBMIT_RESOLUTION_CONTRIBUTION',
      country: 'aravell',
      militaryLoss: 1,
      disaster: { resources: emptyResourceBag(), civilianPopulation: 4, military: 0 },
    })
    state = reduce(state, {
      type: 'SUBMIT_RESOLUTION_CONTRIBUTION',
      country: 'tomerin',
      militaryLoss: 2,
      disaster: { resources: emptyResourceBag(), civilianPopulation: 2, military: 2 },
    })
    expect(state.phase).toBe('negotiation')
  })

  it('rejects invalid Treaty Token reveal and wins when both hidden wins are met', () => {
    let state = {
      ...setupGame('cold-border', 1),
      phase: 'negotiation' as const,
      negotiationStep: 'need' as const,
      activeCountry: 'aravell' as const,
    }
    expect(() => reduce(state, { type: 'REVEAL_TREATY_TOKEN', country: 'aravell' })).toThrow()
    state = {
      ...state,
      countries: {
        ...state.countries,
        aravell: { ...state.countries.aravell, resources: { ...state.countries.aravell.resources, oil: 2, capital: 2 } },
        tomerin: { ...state.countries.tomerin, resources: { ...state.countries.tomerin.resources, wheat: 3 } },
      },
    }
    state = reduce(state, { type: 'REVEAL_TREATY_TOKEN', country: 'aravell' })
    state = reduce(state, { type: 'REVEAL_TREATY_TOKEN', country: 'tomerin' })
    expect(state.ending?.result).toBe('victory')
  })

  it('moves offered resources through the Negotiation pool', () => {
    let state = {
      ...setupGame('cold-border', 1),
      phase: 'negotiation' as const,
      negotiationStep: 'offer' as const,
      activeCountry: 'aravell' as const,
    }
    state = reduce(state, { type: 'OFFER_RESOURCES', country: 'aravell', resources: bag({ wheat: 2 }) })
    state = reduce(state, { type: 'OFFER_RESOURCES', country: 'tomerin', resources: bag({ oil: 1 }) })
    expect(state.collectivePool).toEqual(bag({ wheat: 2, oil: 1 }))
    state = reduce(state, { type: 'CLAIM_RESOURCES', country: 'aravell', resources: bag({ oil: 1 }) })
    state = reduce(state, { type: 'CLAIM_RESOURCES', country: 'tomerin', resources: bag({ wheat: 2 }) })
    expect(state.round).toBe(2)
    expect(state.countries.aravell.resources.oil).toBe(2)
    expect(state.countries.tomerin.resources.wheat).toBe(3)
  })

  it('enforces loss conditions immediately', () => {
    expect(reduce(setupGame('cold-border', 1), { type: 'DEBUG_PATCH_COUNTRY', country: 'aravell', resources: { oil: 0 } }).ending?.reason).toContain(
      'Oil',
    )
    expect(reduce(setupGame('cold-border', 1), { type: 'DEBUG_PATCH_STATE', patch: { globalUnrest: 6 } }).ending?.reason).toContain('Tomerin')
    expect(reduce(setupGame('cold-border', 1), { type: 'DEBUG_PATCH_STATE', patch: { refugeePool: 11 } }).ending?.reason).toContain('Refugee')
    expect(
      reduce(setupGame('cold-border', 1), { type: 'DEBUG_PATCH_COUNTRY', country: 'tomerin', civilianPopulation: 0 }).ending?.reason,
    ).toContain('Civilian')
    expect(reduce(setupGame('cold-border', 1), { type: 'DEBUG_PATCH_COUNTRY', country: 'tomerin', military: 0 }).ending?.reason).toContain(
      'Military',
    )
  })

  it('redacts hands and hidden conditions by viewer', () => {
    let state = setupGame('cold-border', 1)
    const aravellView = redactGameState(state, 'aravell')
    expect(aravellView.hand).toHaveLength(5)
    expect(aravellView.countries.aravell.hiddenWin).toContain('2 Oil')
    expect(aravellView.countries.tomerin.hiddenWin).toBeUndefined()
    state = forceCard(state, 'reveal-hidden-condition')
    state = reduce(state, {
      type: 'TAKE_MAINTENANCE_TURN',
      country: 'aravell',
      eventCardId: 'reveal-hidden-condition',
      eventChoice: { kind: 'reveal-condition', target: 'tomerin', payWith: 'military', condition: 'win' },
      maintenanceAction: { kind: 'skip' },
    })
    const tomerinView = redactGameState(state, 'tomerin')
    expect(tomerinView.countries.aravell.hiddenWin).toContain('2 Oil')
  })
})
