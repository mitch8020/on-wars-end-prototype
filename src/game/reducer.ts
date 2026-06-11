import { getFinalRoundLoss, getImmediateLoss, getMilitaryLossRequirement, getVictory } from './conditions'
import { SCENARIOS, getEventCard } from './scenarios/scenario-0'
import { setupGame, startNextRound } from './setup'
import { RESOURCES, emptyResourceBag } from './types'
import type {
  Action,
  CountryId,
  CountryState,
  EventChoice,
  GameState,
  MaintenanceAction,
  Resource,
  ResourceBag,
  ResolutionPayment,
} from './types'
import {
  addBags,
  checkMaintenanceAction,
  emptyPayment,
  resolutionTotalsMet,
  subtractBags,
  upgradeTarget,
  canPerform,
} from './validators'

function cloneCountry(country: CountryState): CountryState {
  return {
    ...country,
    resources: { ...country.resources },
    revealedConditions: Object.fromEntries(
      Object.entries(country.revealedConditions).map(([countryId, conditions]) => [countryId, [...conditions]]),
    ) as CountryState['revealedConditions'],
  }
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    countries: {
      aravell: cloneCountry(state.countries.aravell),
      tomerin: cloneCountry(state.countries.tomerin),
    },
    eventDeck: [...state.eventDeck],
    eventDiscard: [...state.eventDiscard],
    hands: {
      aravell: [...state.hands.aravell],
      tomerin: [...state.hands.tomerin],
    },
    globalDisasterDeck: [...state.globalDisasterDeck],
    globalDisasterDiscard: [...state.globalDisasterDiscard],
    currentDisaster: state.currentDisaster ? { ...state.currentDisaster } : null,
    maintenanceTurnsTaken: { ...state.maintenanceTurnsTaken },
    resolutionContributions: Object.fromEntries(
      Object.entries(state.resolutionContributions).map(([countryId, contribution]) => [
        countryId,
        {
          ...contribution,
          disaster: {
            resources: { ...contribution.disaster.resources },
            civilianPopulation: contribution.disaster.civilianPopulation,
            military: contribution.disaster.military,
          },
        },
      ]),
    ) as GameState['resolutionContributions'],
    negotiationNeeds: { ...state.negotiationNeeds },
    negotiationOffers: Object.fromEntries(
      Object.entries(state.negotiationOffers).map(([countryId, bag]) => [countryId, { ...bag }]),
    ) as GameState['negotiationOffers'],
    negotiationClaims: Object.fromEntries(
      Object.entries(state.negotiationClaims).map(([countryId, bag]) => [countryId, { ...bag }]),
    ) as GameState['negotiationClaims'],
    collectivePool: { ...state.collectivePool },
    ending: state.ending ? { ...state.ending } : null,
    log: state.log.map((entry) => ({ ...entry })),
  }
}

function log(state: GameState, summary: string, actor?: CountryId): GameState {
  return {
    ...state,
    log: [
      ...state.log,
      {
        index: state.log.length,
        round: state.round,
        phase: state.phase,
        actor,
        summary,
      },
    ],
  }
}

function spendResources(country: CountryState, cost: Partial<ResourceBag>): CountryState {
  const resources = { ...country.resources }
  for (const resource of RESOURCES) resources[resource] -= cost[resource] ?? 0
  return { ...country, resources }
}

function gainResources(country: CountryState, gain: Partial<ResourceBag>): CountryState {
  const resources = { ...country.resources }
  for (const resource of RESOURCES) resources[resource] += gain[resource] ?? 0
  return { ...country, resources }
}

function removeOneCard(hand: string[], cardId: string): string[] {
  const index = hand.indexOf(cardId)
  if (index < 0) throw new Error('Card is not in hand.')
  return [...hand.slice(0, index), ...hand.slice(index + 1)]
}

function nextCountryWithPending(state: GameState, completed: Partial<Record<CountryId, unknown>>): CountryId | null {
  const startIndex = state.countryOrder.indexOf(state.activeCountry)
  for (let offset = 1; offset <= state.countryOrder.length; offset++) {
    const candidate = state.countryOrder[(startIndex + offset) % state.countryOrder.length]
    if (!completed[candidate]) return candidate
  }
  return null
}

function nextMaintenanceCountry(state: GameState, current: CountryId): CountryId | null {
  const startIndex = state.countryOrder.indexOf(current)
  for (let offset = 1; offset <= state.countryOrder.length; offset++) {
    const candidate = state.countryOrder[(startIndex + offset) % state.countryOrder.length]
    if (state.maintenanceTurnsTaken[candidate] < 5) return candidate
  }
  return null
}

function applyEvent(state: GameState, countryId: CountryId, cardId: string, choice: EventChoice): GameState {
  const card = getEventCard(cardId)
  let country = state.countries[countryId]
  const next = state

  if (card.kind === 'lose-resource' && card.resource) {
    country = {
      ...country,
      resources: {
        ...country.resources,
        [card.resource]: Math.max(0, country.resources[card.resource] - 1),
      },
    }
    next.countries[countryId] = country
    return log(next, `${country.name} resolves ${card.title}.`, countryId)
  }

  if (card.kind === 'population-to-refugees') {
    const moved = Math.min(card.amount ?? 0, country.civilianPopulation)
    next.countries[countryId] = { ...country, civilianPopulation: country.civilianPopulation - moved }
    next.refugeePool += moved
    return log(next, `${country.name} moves ${moved} Population to the Refugee Pool.`, countryId)
  }

  if (card.kind === 'global-unrest') {
    next.globalUnrest = Math.max(0, next.globalUnrest + (card.amount ?? 0))
    return log(next, `${card.title} resolves. Global Unrest is now ${next.globalUnrest}.`, countryId)
  }

  if (card.kind === 'military-and-other-population-to-refugees') {
    if (choice.kind !== 'target-country') throw new Error('Target country choice required.')
    const target = next.countries[choice.target]
    next.countries[countryId] = { ...country, military: country.military - 1 }
    next.countries[choice.target] = { ...target, civilianPopulation: target.civilianPopulation - 1 }
    next.refugeePool += 1
    return log(next, `${country.name} loses 1 Military and displaces 1 ${target.name} Population.`, countryId)
  }

  if (card.kind === 'gain-resources') {
    if (choice.kind !== 'gain') throw new Error('Gain choice required.')
    next.countries[countryId] = gainResources(country, choice.resources)
    return log(next, `${country.name} gains resources from ${card.title}.`, countryId)
  }

  if (card.kind === 'upgrade') {
    if (choice.kind !== 'upgrade') throw new Error('Upgrade choice required.')
    let upgraded = country
    for (const upgrade of choice.choices) {
      const to = upgradeTarget(upgrade.from)
      upgraded = spendResources(upgraded, { [upgrade.from]: upgrade.amount })
      upgraded = gainResources(upgraded, { [to]: upgrade.amount })
    }
    next.countries[countryId] = upgraded
    return log(next, `${country.name} resolves ${card.title}.`, countryId)
  }

  if (card.kind === 'reveal-condition') {
    if (choice.kind !== 'reveal-condition') throw new Error('Reveal choice required.')
    const revealed = new Set(country.revealedConditions[choice.target] ?? [])
    revealed.add(choice.condition)
    const paidCountry =
      choice.payWith === 'civilianPopulation'
        ? { ...country, civilianPopulation: country.civilianPopulation - 1 }
        : { ...country, military: country.military - 1 }
    next.countries[countryId] = {
      ...paidCountry,
      revealedConditions: {
        ...paidCountry.revealedConditions,
        [choice.target]: Array.from(revealed),
      },
    }
    return log(next, `${country.name} reveals a hidden ${choice.condition} condition to ${next.countries[choice.target].name}.`, countryId)
  }

  return log(next, `${country.name} resolves ${card.title}.`, countryId)
}

function applyMaintenanceAction(state: GameState, countryId: CountryId, action: MaintenanceAction): GameState {
  let country = state.countries[countryId]
  const next = state

  if (action.kind === 'skip') return log(next, `${country.name} skips their Maintenance action.`, countryId)
  if (action.kind === 'mobilize') {
    country = spendResources(country, { steel: 1, oil: 1 })
    next.countries[countryId] = {
      ...country,
      civilianPopulation: country.civilianPopulation - 1,
      military: country.military + 3,
    }
    return log(next, `${country.name} mobilizes: -1 Steel, -1 Oil, -1 Civilian Population, +3 Military.`, countryId)
  }
  if (action.kind === 'invest') {
    country = spendResources(country, { capital: 2 })
    const gain = action.resource === 'wheat' ? 5 : action.resource === 'steel' ? 4 : 3
    next.countries[countryId] = gainResources(country, { [action.resource]: gain })
    return log(next, `${country.name} invests in ${action.resource}.`, countryId)
  }
  if (action.kind === 'aid') {
    country = spendResources(country, { wheat: 1, capital: 1 })
    const claimed = Math.min(3, next.refugeePool)
    next.countries[countryId] = { ...country, civilianPopulation: country.civilianPopulation + claimed }
    next.refugeePool -= claimed
    return log(next, `${country.name} claims ${claimed} Refugees through Aid.`, countryId)
  }
  if (action.from === 'capital') {
    const rate = action.to === 'wheat' ? 1 : action.to === 'steel' ? 2 : 3
    country = spendResources(country, { capital: action.amount * rate })
    next.countries[countryId] = gainResources(country, { [action.to]: action.amount })
    return log(next, `${country.name} trades Capital for ${action.to}.`, countryId)
  }
  const rate = action.from === 'wheat' ? 1 : action.from === 'steel' ? 2 : 3
  country = spendResources(country, { [action.from]: action.amount })
  next.countries[countryId] = gainResources(country, { capital: action.amount * rate })
  return log(next, `${country.name} trades ${action.from} for Capital.`, countryId)
}

function spendResolutionPayment(country: CountryState, militaryLoss: number, disaster: ResolutionPayment): CountryState {
  const afterResources = spendResources(country, disaster.resources)
  return {
    ...afterResources,
    civilianPopulation: afterResources.civilianPopulation - disaster.civilianPopulation,
    military: afterResources.military - militaryLoss - disaster.military,
  }
}

function allCountriesCompleted<T>(state: GameState, map: Partial<Record<CountryId, T>>): boolean {
  return state.countryOrder.every((countryId) => map[countryId] !== undefined)
}

function finalize(state: GameState): GameState {
  if (state.ending) return state
  const immediateLoss = getImmediateLoss(state)
  if (immediateLoss) return { ...state, phase: 'ended', ending: immediateLoss }
  const victory = getVictory(state)
  if (victory) return { ...state, phase: 'ended', ending: victory }
  return state
}

export function reduce(state: GameState, action: Action): GameState {
  const can = canPerform(state, action)
  if (can !== true) throw new Error(`Illegal action ${action.type}: ${can.reason}`)

  if (action.type === 'NEW_GAME') return setupGame(action.scenarioId, action.seed)

  let next = cloneState(state)

  switch (action.type) {
    case 'TAKE_MAINTENANCE_TURN': {
      next.hands[action.country] = removeOneCard(next.hands[action.country], action.eventCardId)
      next.eventDiscard.push(action.eventCardId)
      next = applyEvent(next, action.country, action.eventCardId, action.eventChoice)
      next = finalize(next)
      if (!next.ending) {
        const actionAllowed = checkMaintenanceAction(next, action.country, action.maintenanceAction)
        if (actionAllowed !== true) throw new Error(`Illegal Maintenance action after Event card: ${actionAllowed.reason}`)
        next = applyMaintenanceAction(next, action.country, action.maintenanceAction)
      }
      next.maintenanceTurnsTaken[action.country] += 1
      const following = nextMaintenanceCountry(next, action.country)
      if (following) {
        next.activeCountry = following
      } else if (!next.ending) {
        next.phase = 'resolution'
        next.activeCountry = next.firstPlayer
        next = log(next, `Maintenance ends. Resolution begins. Military Loss Requirement is ${getMilitaryLossRequirement(next)}.`)
      }
      return finalize(next)
    }
    case 'SUBMIT_RESOLUTION_CONTRIBUTION': {
      next.countries[action.country] = spendResolutionPayment(next.countries[action.country], action.militaryLoss, action.disaster)
      next.resolutionContributions[action.country] = {
        country: action.country,
        militaryLoss: action.militaryLoss,
        disaster: {
          resources: { ...action.disaster.resources },
          civilianPopulation: action.disaster.civilianPopulation,
          military: action.disaster.military,
        },
      }
      next = log(next, `${next.countries[action.country].name} submits Resolution contributions.`, action.country)
      const following = nextCountryWithPending(next, next.resolutionContributions)
      if (following) {
        next.activeCountry = following
      } else if (resolutionTotalsMet(next)) {
        next.phase = 'negotiation'
        next.negotiationStep = 'need'
        next.activeCountry = next.firstPlayer
        next = log(next, 'Resolution requirements were met. Negotiation begins.')
      } else {
        next.phase = 'ended'
        next.ending = {
          result: 'defeat',
          reason: 'The table failed the Resolution requirements.',
          epilogue: SCENARIOS[next.scenarioId].endings.collapse,
        }
      }
      return finalize(next)
    }
    case 'DECLARE_NEED': {
      next.negotiationNeeds[action.country] = { kind: 'resource', resource: action.resource }
      next = log(next, `${next.countries[action.country].name} needs ${action.resource}.`, action.country)
      const following = nextCountryWithPending(next, next.negotiationNeeds)
      if (following) next.activeCountry = following
      else {
        next.negotiationStep = 'offer'
        next.activeCountry = next.firstPlayer
        next = log(next, 'Need Step ends. Offer Step begins.')
      }
      return finalize(next)
    }
    case 'REVEAL_TREATY_TOKEN': {
      next.countries[action.country] = { ...next.countries[action.country], treatyTokenRevealed: true }
      next.negotiationNeeds[action.country] = { kind: 'treaty-token' }
      next = log(next, `${next.countries[action.country].name} reveals their Treaty Token.`, action.country)
      const victory = getVictory(next)
      if (victory) return { ...next, phase: 'ended', ending: victory }
      const following = nextCountryWithPending(next, next.negotiationNeeds)
      if (following) next.activeCountry = following
      else {
        next.negotiationStep = 'offer'
        next.activeCountry = next.firstPlayer
        next = log(next, 'Need Step ends. Offer Step begins.')
      }
      return finalize(next)
    }
    case 'OFFER_RESOURCES': {
      const country = next.countries[action.country]
      next.countries[action.country] = spendResources(country, action.resources)
      next.negotiationOffers[action.country] = { ...action.resources }
      next.collectivePool = addBags(next.collectivePool, action.resources)
      next = log(next, `${country.name} offers resources to the collective pool.`, action.country)
      const following = nextCountryWithPending(next, next.negotiationOffers)
      if (following) next.activeCountry = following
      else {
        next.negotiationStep = 'claim'
        next.activeCountry = next.firstPlayer
        next = log(next, 'Offer Step ends. Claim Step begins.')
      }
      return finalize(next)
    }
    case 'CLAIM_RESOURCES': {
      const country = next.countries[action.country]
      next.countries[action.country] = gainResources(country, action.resources)
      next.collectivePool = subtractBags(next.collectivePool, action.resources)
      next.negotiationClaims[action.country] = { ...action.resources }
      next = log(next, `${country.name} claims resources from the collective pool.`, action.country)
      const following = nextCountryWithPending(next, next.negotiationClaims)
      if (following) return finalize({ ...next, activeCountry: following })

      for (const resource of RESOURCES) {
        let remaining = next.collectivePool[resource]
        for (const countryId of next.countryOrder) {
          if (remaining <= 0) break
          const offered = next.negotiationOffers[countryId]?.[resource] ?? 0
          const returned = Math.min(offered, remaining)
          if (returned > 0) {
            next.countries[countryId] = gainResources(next.countries[countryId], { [resource]: returned })
            remaining -= returned
          }
        }
      }
      next.collectivePool = emptyResourceBag()
      const finalRoundLoss = getFinalRoundLoss(next)
      if (finalRoundLoss) return { ...next, phase: 'ended', ending: finalRoundLoss }
      next = startNextRound(next)
      return finalize(next)
    }
    case 'DEBUG_PATCH_STATE': {
      next = { ...next, ...action.patch }
      return finalize(log(next, '[debug] patched global state'))
    }
    case 'DEBUG_PATCH_COUNTRY': {
      const country = next.countries[action.country]
      next.countries[action.country] = {
        ...country,
        resources: action.resources ? { ...country.resources, ...action.resources } : country.resources,
        civilianPopulation: action.civilianPopulation ?? country.civilianPopulation,
        military: action.military ?? country.military,
      }
      return finalize(log(next, `[debug] patched ${country.name}`))
    }
    case 'NEW_GAME':
      return setupGame(action.scenarioId, action.seed)
  }
}
