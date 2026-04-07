import { getSpecialAsset } from './scenarios/countries'
import { RESOURCES } from './types'
import type { Action, CanResult, CountryId, CountryState, GameState } from './types'

const ok: CanResult = true
const no = (reason: string): CanResult => ({ reason })

function isActiveDelegate(state: GameState, country: CountryId): CanResult {
  if (state.phase !== 'convention') return no('Not in Convention phase.')
  if (state.activeDelegate !== country) return no('Not your turn at the table.')

  const currentCountry = state.countries[country]
  if (!currentCountry) return no('Unknown country.')
  if (currentCountry.walkedOut) return no('You have walked out for this Convention.')

  return ok
}

function pendingOfferIsForMe(state: GameState, country: CountryId): CanResult {
  const offer = state.pendingOffer
  if (!offer) return no('No offer on the table.')
  if (!offer.named.includes(country)) return no('That offer is not addressed to you.')
  if (offer.responses[country] !== 'pending') return no('You have already responded.')
  return ok
}

function canAfford(c: CountryState, cost: Partial<Record<(typeof RESOURCES)[number], number>>): CanResult {
  for (const resource of RESOURCES) {
    const required = cost[resource]
    if (required !== undefined && c.resources[resource] < required) {
      return no(`Not enough ${resource}.`)
    }
  }
  return ok
}

function maintenanceTurn(state: GameState, country: CountryId): CanResult {
  if (state.phase !== 'maintenance') return no('Not in Maintenance phase.')

  const currentCountry = state.countries[country]
  if (!currentCountry) return no('Unknown country.')
  if (currentCountry.maintenanceDone) return no('You have declared maintenance done.')
  if (currentCountry.maintenanceActionsTaken >= 2) {
    return no('You have already taken 2 Maintenance actions this round.')
  }

  return ok
}

export function canPerform(state: GameState, action: Action): CanResult {
  if (state.ending && action.type !== 'NEW_GAME') return no('Game is over.')

  switch (action.type) {
    case 'NEW_GAME':
      return ok

    case 'TABLE_OFFER': {
      const result = isActiveDelegate(state, action.proposer)
      if (result !== true) return result
      if (state.pendingOffer) return no('An offer is already on the table.')
      if (state.pendingMotion) return no('A motion is on the table.')
      if (state.sessionTrack <= 0) return no('Session track is empty.')
      if (action.named.length === 0) return no('Name at least one delegate.')
      return ok
    }

    case 'COUNTER_OFFER': {
      const result = pendingOfferIsForMe(state, action.from)
      if (result !== true) return result

      const offer = state.pendingOffer
      if (!offer) return no('No offer on the table.')
      if (offer.counterChain >= 3) return no('Counter chain limit reached.')
      if (state.sessionTrack <= 0) return no('Session track is empty.')

      return ok
    }

    case 'RESPOND_OFFER': {
      const result = pendingOfferIsForMe(state, action.from)
      if (result !== true) return result
      return ok
    }

    case 'PROPOSE_TREATY': {
      const result = isActiveDelegate(state, action.proposer)
      if (result !== true) return result
      if (state.sessionTrack <= 0) return no('Session track is empty.')

      const proposer = state.countries[action.proposer]
      if (!proposer || proposer.treatyTokens <= 0) return no('No Treaty tokens left.')
      if (action.signers.length < 2) return no('A treaty needs at least two signers.')
      if (!action.signers.includes(action.proposer)) return no('Proposer must be a signer.')

      return ok
    }

    case 'CALL_MOTION': {
      const result = isActiveDelegate(state, action.proposer)
      if (result !== true) return result
      if (state.pendingOffer) return no('Resolve the offer on the table first.')
      if (state.pendingMotion) return no('A motion is already on the table.')
      if (state.sessionTrack <= 0) return no('Session track is empty.')
      return ok
    }

    case 'VOTE_MOTION': {
      const motion = state.pendingMotion
      if (!motion) return no('No motion on the table.')
      if (motion.votes[action.from] === undefined) return no('You are not eligible to vote on this motion.')
      if (motion.votes[action.from] !== 'pending') return no('You have already voted.')
      return ok
    }

    case 'YIELD': {
      const result = isActiveDelegate(state, action.from)
      if (result !== true) return result
      return ok
    }

    case 'WALK_OUT': {
      const result = isActiveDelegate(state, action.from)
      if (result !== true) return result
      return ok
    }

    case 'ADJOURN_CONVENTION':
      if (state.phase !== 'convention') return no('Not in convention.')
      return ok

    case 'M_MOBILIZE': {
      const result = maintenanceTurn(state, action.from)
      if (result !== true) return result
      const currentCountry = state.countries[action.from]
      if (!currentCountry) return no('Unknown country.')
      return canAfford(currentCountry, { steel: 1, capital: 1 })
    }

    case 'M_INVEST': {
      const result = maintenanceTurn(state, action.from)
      if (result !== true) return result
      const currentCountry = state.countries[action.from]
      if (!currentCountry) return no('Unknown country.')
      return canAfford(currentCountry, { capital: 2 })
    }

    case 'M_AID': {
      const result = maintenanceTurn(state, action.from)
      if (result !== true) return result

      const currentCountry = state.countries[action.from]
      if (!currentCountry) return no('Unknown country.')

      const affordance = canAfford(currentCountry, { wheat: 1, capital: 1 })
      if (affordance !== true) return affordance
      if (action.target === 'corridor' && !state.refugeeCorridorOpen) {
        return no('The Refugee Corridor is closed.')
      }
      return ok
    }

    case 'M_INTELLIGENCE': {
      const result = maintenanceTurn(state, action.from)
      if (result !== true) return result
      const currentCountry = state.countries[action.from]
      if (!currentCountry) return no('Unknown country.')
      return canAfford(currentCountry, { capital: 1 })
    }

    case 'M_STAND_DOWN': {
      const result = maintenanceTurn(state, action.from)
      if (result !== true) return result
      return ok
    }

    case 'M_USE_SPECIAL_ASSET': {
      if (state.phase !== 'maintenance') return no('Not in Maintenance phase.')

      const currentCountry = state.countries[action.from]
      if (!currentCountry) return no('Unknown country.')
      if (currentCountry.specialAssetUsedThisRound) return no('Special asset already used this round.')

      const asset = getSpecialAsset(action.from)
      if (!asset) return no('No special asset.')
      if (asset === 'northern-granaries') return canAfford(currentCountry, { wheat: 2 })
      return canAfford(currentCountry, { oil: 2 })
    }

    case 'M_DECLARE_DONE': {
      if (state.phase !== 'maintenance') return no('Not in maintenance.')

      const currentCountry = state.countries[action.from]
      if (!currentCountry) return no('Unknown country.')
      if (currentCountry.maintenanceDone) return no('Already done.')

      return ok
    }

    case 'BEGIN_ESCALATION':
      if (state.phase !== 'maintenance') return no('Finish maintenance first.')
      if (!state.countryIds.every((countryId) => state.countries[countryId]?.maintenanceDone === true)) {
        return no('All players must declare done.')
      }
      return ok

    case 'RESOLVE_CRISIS':
    case 'RESOLVE_PROVOCATION':
    case 'OPEN_TWIST_ENVELOPE':
    case 'ADVANCE_ROUND':
      if (state.phase !== 'escalation') return no('Not in escalation step.')
      return ok

    case 'DEBUG_PATCH_COUNTRY':
    case 'DEBUG_SET_PHASE':
    case 'DEBUG_SET_ESCALATION':
    case 'DEBUG_TRIGGER_TWIST':
      return ok
  }
}
