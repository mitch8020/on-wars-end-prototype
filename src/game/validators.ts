import type { Action, CanResult, CountryState, GameState, Resource } from './types'
import { getSpecialAsset } from './scenarios/countries'

const ok: CanResult = true
const no = (reason: string): CanResult => ({ reason })

function isActiveDelegate(state: GameState, country: string): CanResult {
  if (state.phase !== 'convention') return no('Not in Convention phase.')
  if (state.activeDelegate !== country) return no('Not your turn at the table.')
  const c = state.countries[country as keyof typeof state.countries]
  if (c?.walkedOut) return no('You have walked out for this Convention.')
  return ok
}

function pendingOfferIsForMe(state: GameState, country: string): CanResult {
  if (!state.pendingOffer) return no('No offer on the table.')
  if (!state.pendingOffer.named.includes(country as never)) return no('That offer is not addressed to you.')
  if (state.pendingOffer.responses[country as never] !== 'pending') return no('You have already responded.')
  return ok
}

function canAfford(c: CountryState, cost: Partial<Record<Resource, number>>): CanResult {
  for (const [r, n] of Object.entries(cost)) {
    if ((c.resources[r as Resource] ?? 0) < (n as number)) return no(`Not enough ${r}.`)
  }
  return ok
}

function maintenanceTurn(state: GameState, country: string): CanResult {
  if (state.phase !== 'maintenance') return no('Not in Maintenance phase.')
  const c = state.countries[country as keyof typeof state.countries]
  if (!c) return no('Unknown country.')
  if (c.maintenanceDone) return no('You have declared maintenance done.')
  if (c.maintenanceActionsTaken >= 2) return no('You have already taken 2 Maintenance actions this round.')
  return ok
}

export function canPerform(state: GameState, action: Action): CanResult {
  if (state.ending && action.type !== 'NEW_GAME') return no('Game is over.')
  switch (action.type) {
    case 'NEW_GAME':
      return ok

    // ---- Convention ----
    case 'TABLE_OFFER': {
      const r = isActiveDelegate(state, action.proposer)
      if (r !== true) return r
      if (state.pendingOffer) return no('An offer is already on the table.')
      if (state.pendingMotion) return no('A motion is on the table.')
      if (state.sessionTrack <= 0) return no('Session track is empty.')
      if (action.named.length === 0) return no('Name at least one delegate.')
      return ok
    }
    case 'COUNTER_OFFER': {
      const r = pendingOfferIsForMe(state, action.from)
      if (r !== true) return r
      if (state.pendingOffer!.counterChain >= 3) return no('Counter chain limit reached.')
      if (state.sessionTrack <= 0) return no('Session track is empty.')
      return ok
    }
    case 'RESPOND_OFFER': {
      const r = pendingOfferIsForMe(state, action.from)
      if (r !== true) return r
      return ok
    }
    case 'PROPOSE_TREATY': {
      const r = isActiveDelegate(state, action.proposer)
      if (r !== true) return r
      if (state.sessionTrack <= 0) return no('Session track is empty.')
      const c = state.countries[action.proposer]
      if (!c || c.treatyTokens <= 0) return no('No Treaty tokens left.')
      if (action.signers.length < 2) return no('A treaty needs at least two signers.')
      if (!action.signers.includes(action.proposer)) return no('Proposer must be a signer.')
      return ok
    }
    case 'CALL_MOTION': {
      const r = isActiveDelegate(state, action.proposer)
      if (r !== true) return r
      if (state.pendingOffer) return no('Resolve the offer on the table first.')
      if (state.pendingMotion) return no('A motion is already on the table.')
      if (state.sessionTrack <= 0) return no('Session track is empty.')
      return ok
    }
    case 'VOTE_MOTION': {
      if (!state.pendingMotion) return no('No motion on the table.')
      if (state.pendingMotion.votes[action.from] !== 'pending') return no('You have already voted.')
      return ok
    }
    case 'YIELD': {
      const r = isActiveDelegate(state, action.from)
      if (r !== true) return r
      return ok
    }
    case 'WALK_OUT': {
      const r = isActiveDelegate(state, action.from)
      if (r !== true) return r
      return ok
    }
    case 'ADJOURN_CONVENTION':
      if (state.phase !== 'convention') return no('Not in convention.')
      return ok

    // ---- Maintenance ----
    case 'M_MOBILIZE': {
      const r = maintenanceTurn(state, action.from)
      if (r !== true) return r
      const c = state.countries[action.from]!
      return canAfford(c, { steel: 1, capital: 1 })
    }
    case 'M_INVEST': {
      const r = maintenanceTurn(state, action.from)
      if (r !== true) return r
      const c = state.countries[action.from]!
      return canAfford(c, { capital: 2 })
    }
    case 'M_AID': {
      const r = maintenanceTurn(state, action.from)
      if (r !== true) return r
      const c = state.countries[action.from]!
      const aff = canAfford(c, { wheat: 1, capital: 1 })
      if (aff !== true) return aff
      if (action.target === 'corridor' && !state.refugeeCorridorOpen) return no('The Refugee Corridor is closed.')
      return ok
    }
    case 'M_INTELLIGENCE': {
      const r = maintenanceTurn(state, action.from)
      if (r !== true) return r
      const c = state.countries[action.from]!
      return canAfford(c, { capital: 1 })
    }
    case 'M_STAND_DOWN': {
      const r = maintenanceTurn(state, action.from)
      if (r !== true) return r
      return ok
    }
    case 'M_USE_SPECIAL_ASSET': {
      if (state.phase !== 'maintenance') return no('Not in Maintenance phase.')
      const c = state.countries[action.from]
      if (!c) return no('Unknown country.')
      if (c.specialAssetUsedThisRound) return no('Special asset already used this round.')
      const asset = getSpecialAsset(action.from)
      if (!asset) return no('No special asset.')
      if (asset === 'northern-granaries') return canAfford(c, { wheat: 2 })
      if (asset === 'refineries') return canAfford(c, { oil: 2 })
      return ok
    }
    case 'M_DECLARE_DONE': {
      if (state.phase !== 'maintenance') return no('Not in maintenance.')
      const c = state.countries[action.from]
      if (!c) return no('Unknown country.')
      if (c.maintenanceDone) return no('Already done.')
      return ok
    }

    case 'BEGIN_ESCALATION':
      if (state.phase !== 'maintenance') return no('Finish maintenance first.')
      if (!state.countryIds.every((id) => state.countries[id]!.maintenanceDone))
        return no('All players must declare done.')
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
