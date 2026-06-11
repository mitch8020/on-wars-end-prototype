import { canRevealTreatyToken, getMilitaryLossRequirement } from './conditions'
import { getEventCard } from './scenarios/scenario-0'
import { RESOURCES, emptyResourceBag } from './types'
import type {
  Action,
  CanResult,
  CountryId,
  EventChoice,
  GameState,
  MaintenanceAction,
  Resource,
  ResourceBag,
  ResolutionPayment,
} from './types'

const ok: CanResult = true
const no = (reason: string): CanResult => ({ reason })

export function addBags(a: ResourceBag, b: ResourceBag): ResourceBag {
  return {
    capital: a.capital + b.capital,
    wheat: a.wheat + b.wheat,
    steel: a.steel + b.steel,
    oil: a.oil + b.oil,
  }
}

export function subtractBags(a: ResourceBag, b: ResourceBag): ResourceBag {
  return {
    capital: a.capital - b.capital,
    wheat: a.wheat - b.wheat,
    steel: a.steel - b.steel,
    oil: a.oil - b.oil,
  }
}

export function bagTotal(bag: ResourceBag): number {
  return RESOURCES.reduce((sum, resource) => sum + bag[resource], 0)
}

export function hasResources(owned: ResourceBag, cost: Partial<ResourceBag>): CanResult {
  for (const resource of RESOURCES) {
    const required = cost[resource] ?? 0
    if (required < 0) return no('Costs cannot be negative.')
    if (owned[resource] < required) return no(`Not enough ${resource}.`)
  }
  return ok
}

export function isEmptyBag(bag: ResourceBag): boolean {
  return RESOURCES.every((resource) => bag[resource] === 0)
}

function nonNegativeBag(bag: ResourceBag): CanResult {
  return RESOURCES.every((resource) => Number.isInteger(bag[resource]) && bag[resource] >= 0)
    ? ok
    : no('Resource amounts must be non-negative whole numbers.')
}

export function emptyPayment(): ResolutionPayment {
  return { resources: emptyResourceBag(), civilianPopulation: 0, military: 0 }
}

function paymentTotal(payment: ResolutionPayment): number {
  return bagTotal(payment.resources) + payment.civilianPopulation + payment.military
}

export function upgradeTarget(resource: Resource): Resource {
  if (resource === 'capital') return 'wheat'
  if (resource === 'wheat') return 'steel'
  if (resource === 'steel') return 'oil'
  return 'capital'
}

function checkEventChoice(state: GameState, countryId: CountryId, cardId: string, choice: EventChoice): CanResult {
  const card = getEventCard(cardId)
  const country = state.countries[countryId]
  if (card.kind === 'gain-resources') {
    if (choice.kind !== 'gain') return no('Choose which resources to gain.')
    const amounts = nonNegativeBag(choice.resources)
    if (amounts !== true) return amounts
    if (bagTotal(choice.resources) !== card.amount) return no(`Gain exactly ${card.amount} resource(s).`)
    return ok
  }
  if (card.kind === 'upgrade') {
    if (choice.kind !== 'upgrade') return no('Choose upgrade resources.')
    if (choice.choices.length < 1 || choice.choices.length > (card.amount ?? 1)) {
      return no(`Choose 1 to ${card.amount ?? 1} upgrade step(s).`)
    }
    let simulated = { ...country.resources }
    for (const upgrade of choice.choices) {
      if (!Number.isInteger(upgrade.amount) || upgrade.amount <= 0) return no('Upgrade amounts must be positive whole numbers.')
      if (simulated[upgrade.from] < upgrade.amount) return no(`Not enough ${upgrade.from} to upgrade.`)
      const to = upgradeTarget(upgrade.from)
      simulated = {
        ...simulated,
        [upgrade.from]: simulated[upgrade.from] - upgrade.amount,
        [to]: simulated[to] + upgrade.amount,
      }
    }
    return ok
  }
  if (card.kind === 'military-and-other-population-to-refugees') {
    if (choice.kind !== 'target-country') return no('Choose the other country.')
    if (choice.target === countryId) return no('Choose another player.')
    if (state.countries[choice.target].civilianPopulation <= 0) return no('Target has no Civilian Population to move.')
    return ok
  }
  if (card.kind === 'reveal-condition') {
    if (choice.kind !== 'reveal-condition') return no('Choose condition reveal details.')
    if (choice.target === countryId) return no('Choose another player.')
    if (choice.payWith === 'civilianPopulation' && country.civilianPopulation <= 1) {
      return no('Cannot pay Civilian Population without reaching 0.')
    }
    if (choice.payWith === 'military' && country.military <= 1) return no('Cannot pay Military without reaching 0.')
    return ok
  }
  return choice.kind === 'none' ? ok : no('This Event card does not take choices.')
}

export function checkMaintenanceAction(state: GameState, countryId: CountryId, action: MaintenanceAction): CanResult {
  const country = state.countries[countryId]
  if (action.kind === 'skip') return ok
  if (action.kind === 'mobilize') {
    const affordance = hasResources(country.resources, { steel: 1, oil: 1 })
    if (affordance !== true) return affordance
    if (country.civilianPopulation <= 1) return no('Mobilize would reduce Civilian Population to 0.')
    return ok
  }
  if (action.kind === 'invest') return hasResources(country.resources, { capital: 2 })
  if (action.kind === 'aid') return hasResources(country.resources, { wheat: 1, capital: 1 })
  if (!Number.isInteger(action.amount) || action.amount <= 0) return no('Trade amount must be a positive whole number.')
  if (action.from === action.to) return no('Trade must convert between different resources.')
  if (action.from !== 'capital' && action.to !== 'capital') {
    return no('Trade must convert Capital to a commodity or a commodity to Capital.')
  }
  if (action.from === 'capital') {
    const rate = action.to === 'wheat' ? 1 : action.to === 'steel' ? 2 : 3
    return hasResources(country.resources, { capital: action.amount * rate })
  }
  return hasResources(country.resources, { [action.from]: action.amount })
}

function totalContributedMilitaryLoss(state: GameState): number {
  return Object.values(state.resolutionContributions).reduce((sum, contribution) => sum + contribution.militaryLoss, 0)
}

function totalContributedDisaster(state: GameState): ResolutionPayment {
  return Object.values(state.resolutionContributions).reduce<ResolutionPayment>(
    (acc, contribution) => {
      return {
        resources: addBags(acc.resources, contribution.disaster.resources),
        civilianPopulation: acc.civilianPopulation + contribution.disaster.civilianPopulation,
        military: acc.military + contribution.disaster.military,
      }
    },
    emptyPayment(),
  )
}

function disasterRequiredSoFar(state: GameState, payment: ResolutionPayment): CanResult {
  const disaster = state.currentDisaster
  if (!disaster) return no('No Global Disaster is active.')
  const total = totalContributedDisaster(state)
  const next = {
    resources: addBags(total.resources, payment.resources),
    civilianPopulation: total.civilianPopulation + payment.civilianPopulation,
    military: total.military + payment.military,
  }
  if (disaster.kind === 'pandemic') {
    if (!isEmptyBag(payment.resources)) return no('Pandemic can only be paid with Civilian Population and/or Military.')
    if (paymentTotal(next) > disaster.requirement) return no('Pandemic contribution exceeds the remaining requirement.')
    return ok
  }
  if (!disaster.resource) return no('This Global Disaster has no resource requirement.')
  const otherResources = { ...payment.resources, [disaster.resource]: 0 }
  if (!isEmptyBag(otherResources) || payment.civilianPopulation > 0 || payment.military > 0) {
    return no(`${disaster.title} must be paid with ${disaster.resource}.`)
  }
  if (next.resources[disaster.resource] > disaster.requirement) return no(`${disaster.title} contribution exceeds the remaining requirement.`)
  return ok
}

export function resolutionTotalsMet(state: GameState): boolean {
  const disaster = state.currentDisaster
  if (!disaster) return false
  const militaryMet = totalContributedMilitaryLoss(state) >= getMilitaryLossRequirement(state)
  const disasterContribution = totalContributedDisaster(state)
  const disasterMet =
    disaster.kind === 'pandemic'
      ? paymentTotal(disasterContribution) >= disaster.requirement
      : disaster.resource !== undefined && disasterContribution.resources[disaster.resource] >= disaster.requirement
  return militaryMet && disasterMet
}

export function canPerform(state: GameState, action: Action): CanResult {
  if (state.ending && action.type !== 'NEW_GAME') return no('Game is over.')

  switch (action.type) {
    case 'NEW_GAME':
      return ok
    case 'TAKE_MAINTENANCE_TURN': {
      if (state.phase !== 'maintenance') return no('Not in Maintenance Phase.')
      if (state.activeCountry !== action.country) return no('Not your Maintenance turn.')
      if (state.maintenanceTurnsTaken[action.country] >= 5) return no('This country has completed 5 Maintenance turns.')
      if (!state.hands[action.country].includes(action.eventCardId)) return no('That Event card is not in your hand.')
      const eventChoice = checkEventChoice(state, action.country, action.eventCardId, action.eventChoice)
      if (eventChoice !== true) return eventChoice
      return ok
    }
    case 'SUBMIT_RESOLUTION_CONTRIBUTION': {
      if (state.phase !== 'resolution') return no('Not in Resolution Phase.')
      if (state.activeCountry !== action.country) return no('Not your Resolution contribution window.')
      if (state.resolutionContributions[action.country]) return no('You already contributed this Resolution Phase.')
      if (!Number.isInteger(action.militaryLoss) || action.militaryLoss < 0) return no('Military loss must be a non-negative whole number.')
      const paymentAmounts = nonNegativeBag(action.disaster.resources)
      if (paymentAmounts !== true) return paymentAmounts
      if (!Number.isInteger(action.disaster.civilianPopulation) || action.disaster.civilianPopulation < 0) {
        return no('Civilian Population contribution must be a non-negative whole number.')
      }
      if (!Number.isInteger(action.disaster.military) || action.disaster.military < 0) {
        return no('Military disaster contribution must be a non-negative whole number.')
      }
      const country = state.countries[action.country]
      const resourceAffordance = hasResources(country.resources, action.disaster.resources)
      if (resourceAffordance !== true) return resourceAffordance
      if (country.civilianPopulation < action.disaster.civilianPopulation) return no('Not enough Civilian Population.')
      if (country.military < action.militaryLoss + action.disaster.military) return no('Not enough Military.')
      if (totalContributedMilitaryLoss(state) + action.militaryLoss > getMilitaryLossRequirement(state)) {
        return no('Military loss contribution exceeds the remaining requirement.')
      }
      return disasterRequiredSoFar(state, action.disaster)
    }
    case 'DECLARE_NEED':
    case 'REVEAL_TREATY_TOKEN': {
      if (state.phase !== 'negotiation' || state.negotiationStep !== 'need') return no('Not in the Need Step.')
      if (state.activeCountry !== action.country) return no('Not your Need Step.')
      if (state.negotiationNeeds[action.country]) return no('You already completed the Need Step.')
      if (action.type === 'REVEAL_TREATY_TOKEN' && !canRevealTreatyToken(state, action.country)) {
        return no('Your asymmetric win condition is not currently met.')
      }
      return ok
    }
    case 'OFFER_RESOURCES': {
      if (state.phase !== 'negotiation' || state.negotiationStep !== 'offer') return no('Not in the Offer Step.')
      if (state.activeCountry !== action.country) return no('Not your Offer Step.')
      if (state.negotiationOffers[action.country]) return no('You already offered resources.')
      const amounts = nonNegativeBag(action.resources)
      if (amounts !== true) return amounts
      return hasResources(state.countries[action.country].resources, action.resources)
    }
    case 'CLAIM_RESOURCES': {
      if (state.phase !== 'negotiation' || state.negotiationStep !== 'claim') return no('Not in the Claim Step.')
      if (state.activeCountry !== action.country) return no('Not your Claim Step.')
      if (state.negotiationClaims[action.country]) return no('You already claimed resources.')
      const amounts = nonNegativeBag(action.resources)
      if (amounts !== true) return amounts
      return hasResources(state.collectivePool, action.resources)
    }
    case 'DEBUG_PATCH_STATE':
    case 'DEBUG_PATCH_COUNTRY':
      return ok
  }
}
