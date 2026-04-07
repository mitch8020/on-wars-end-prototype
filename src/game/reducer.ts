import type {
  Action,
  ActionLogEntry,
  CountryId,
  CountryState,
  CrisisCard,
  Effect,
  GameState,
  Motion,
  Offer,
  Resource,
  Treaty,
  TreatyTerm,
} from './types'
import { RESOURCES } from './types'
import { canPerform } from './validators'
import { setupGame } from './setup'
import { checkAndApplyRedLines, resolveEnding } from './conditions'
import { TUTORIAL_CRISIS } from './scenarios/crisis-tutorial'
import { PROVOCATIONS } from './scenarios/provocations'
import { SCENARIOS } from './scenarios/scenario-0'
import { runInvariants } from './invariants'
import { getCountry } from './lookups'

const ALL_CARDS_BY_ID: Partial<Record<string, CrisisCard>> = Object.fromEntries(
  [...TUTORIAL_CRISIS, ...PROVOCATIONS].map((c) => [c.id, c]),
)

export function getCard(id: string): CrisisCard {
  const c = ALL_CARDS_BY_ID[id]
  if (!c) throw new Error(`Unknown card id: ${id}`)
  return c
}

function nextId(state: GameState): [number, GameState] {
  const id = state.nextId
  return [id, { ...state, nextId: id + 1 }]
}

function log(state: GameState, action: Action, summary: string, actor?: CountryId): GameState {
  const entry: ActionLogEntry = {
    index: state.log.length,
    round: state.round,
    phase: state.phase,
    actor,
    action,
    summary,
  }
  return { ...state, log: [...state.log, entry] }
}

function cloneOffer(offer: Offer | null): Offer | null {
  if (!offer) return null

  return {
    ...offer,
    named: [...offer.named],
    terms: {
      ...offer.terms,
      transfers: offer.terms.transfers.map((transfer) => ({ ...transfer })),
    },
    responses: { ...offer.responses },
  }
}

function cloneMotion(motion: Motion | null): Motion | null {
  if (!motion) return null

  return {
    ...motion,
    votes: { ...motion.votes },
  }
}

function clone(state: GameState): GameState {
  const countries: GameState['countries'] = {}
  for (const id of state.countryIds) {
    const country = getCountry(state, id)
    countries[id] = {
      ...country,
      resources: { ...country.resources },
      pendingIncome: country.pendingIncome.map((income) => ({ ...income })),
    }
  }

  return {
    ...state,
    countries,
    pendingOffer: cloneOffer(state.pendingOffer),
    pendingMotion: cloneMotion(state.pendingMotion),
    treaties: state.treaties.map((t) => ({ ...t, terms: t.terms.map((term) => ({ ...term })) })),
    brokenTreaties: state.brokenTreaties.map((t) => ({ ...t })),
    crisisDeck: [...state.crisisDeck],
    crisisDiscard: [...state.crisisDiscard],
    provocationDeck: [...state.provocationDeck],
    provocationDiscard: [...state.provocationDiscard],
    log: [...state.log],
  }
}

function spendResources(c: CountryState, cost: Partial<Record<Resource, number>>): CountryState {
  const r: CountryState['resources'] = { ...c.resources }
  for (const resource of RESOURCES) {
    const amount = cost[resource]
    if (amount !== undefined) r[resource] -= amount
  }
  return { ...c, resources: r }
}
function gainResource(c: CountryState, res: Resource, amount: number): CountryState {
  return { ...c, resources: { ...c.resources, [res]: c.resources[res] + amount } }
}

function requirePendingOffer(state: GameState): Offer {
  const offer = state.pendingOffer
  if (!offer) throw new Error('Expected a pending offer.')
  return offer
}

function requirePendingMotion(state: GameState): Motion {
  const motion = state.pendingMotion
  if (!motion) throw new Error('Expected a pending motion.')
  return motion
}

function passDelegate(state: GameState): GameState {
  const order = state.delegateOrder.filter((id) => !getCountry(state, id).walkedOut)
  if (order.length === 0) return { ...state, sessionTrack: 0 }
  const idx = order.indexOf(state.activeDelegate)
  const next = order[(idx + 1) % order.length]
  return { ...state, activeDelegate: next }
}

function spendSession(state: GameState): GameState {
  return { ...state, sessionTrack: Math.max(0, state.sessionTrack - 1) }
}

// =====================================================================
// Reducer
// =====================================================================

export function reduce(state: GameState, action: Action): GameState {
  const can = canPerform(state, action)
  if (can !== true)
    throw new Error(`Illegal action ${action.type}: ${can.reason}`)

  let s = clone(state)

  switch (action.type) {
    case 'NEW_GAME':
      return runInvariants(setupGame(action.scenarioId, action.seed))

    // ---- Convention -------------------------------------------------
    case 'TABLE_OFFER': {
      const [id, ns] = nextId(s)
      s = ns
      const responses: Offer['responses'] = {}
      for (const c of action.named) responses[c] = 'pending'
      const offer: Offer = {
        id: `offer-${id}`,
        proposer: action.proposer,
        named: [...action.named],
        terms: { ...action.terms, transfers: action.terms.transfers.map((t) => ({ ...t })) },
        duration: action.duration,
        status: 'pending',
        responses,
        counterChain: 0,
      }
      s.pendingOffer = offer
      s = spendSession(s)
      s.consecutiveYields = 0
      s = log(s, action, `${action.proposer} tables an offer to ${action.named.join(', ')}.`, action.proposer)
      s = passDelegate(s)
      return finalize(s)
    }
    case 'COUNTER_OFFER': {
      const [id, ns] = nextId(s)
      s = ns
      const old = requirePendingOffer(s)
      const responses: Offer['responses'] = {}
      // The proposer of the original now becomes the responder
      const newNamed = [old.proposer]
      for (const c of newNamed) responses[c] = 'pending'
      const offer: Offer = {
        id: `offer-${id}`,
        proposer: action.from,
        named: newNamed,
        terms: { ...action.terms, transfers: action.terms.transfers.map((t) => ({ ...t })) },
        duration: action.duration,
        status: 'pending',
        responses,
        counterChain: old.counterChain + 1,
        parentOfferId: old.id,
      }
      s.pendingOffer = offer
      s = spendSession(s)
      s.consecutiveYields = 0
      s = log(s, action, `${action.from} counter-offers (chain ${offer.counterChain}/3).`, action.from)
      // Counter does not pass delegate — chain returns to original proposer to respond
      return finalize(s)
    }
    case 'RESPOND_OFFER': {
      const o = requirePendingOffer(s)
      o.responses[action.from] = action.response
      const allResponded = o.named.every((countryId) => {
        const response = o.responses[countryId]
        return response !== undefined && response !== 'pending'
      })
      if (allResponded) {
        const allAccept = o.named.every((countryId) => o.responses[countryId] === 'accept')
        if (allAccept) {
          // Apply immediate transfers now (offers are non-binding but immediate effects DO move).
          for (const t of o.terms.transfers) {
            if (t.dueRound === 'immediate') {
              const from = getCountry(s, t.from)
              const to = getCountry(s, t.to)
              if (from.resources[t.resource] >= t.amount) {
                s.countries[t.from] = spendResources(from, { [t.resource]: t.amount })
                s.countries[t.to] = gainResource(to, t.resource, t.amount)
              }
            }
          }
          o.status = 'accepted'
          s = log(s, action, `Offer accepted by ${action.from}.`, action.from)
        } else {
          o.status = 'declined'
          s.pendingOffer = null
          s = log(s, action, `Offer declined.`, action.from)
        }
      } else {
        s = log(s, action, `${action.from} responds: ${action.response}.`, action.from)
      }
      // Responding is free — does NOT spend a session step (responses are part of the offer flow).
      // The active delegate doesn't change either.
      return finalize(s)
    }
    case 'PROPOSE_TREATY': {
      const proposer = getCountry(s, action.proposer)
      s.countries[action.proposer] = { ...proposer, treatyTokens: proposer.treatyTokens - 1 }
      const [id, ns] = nextId(s)
      s = ns
      const treaty: Treaty = {
        id: `treaty-${id}`,
        signers: [...action.signers],
        terms: action.terms.map((t): TreatyTerm => ({ ...t })),
        note: action.note,
        signedRound: s.round,
        status: 'binding',
      }
      s.treaties.push(treaty)
      // Apply immediate (current-round) transfers right now
      for (const term of treaty.terms) {
        if (term.kind === 'transfer' && term.dueRound <= s.round) {
          const from = getCountry(s, term.from)
          const to = getCountry(s, term.to)
          if (from.resources[term.resource] >= term.amount) {
            s.countries[term.from] = spendResources(from, { [term.resource]: term.amount })
            s.countries[term.to] = gainResource(to, term.resource, term.amount)
          }
        }
      }
      // Clear any pending offer that this treaty resolves
      s.pendingOffer = null
      s = spendSession(s)
      s.consecutiveYields = 0
      const isCeasefire = treaty.terms.some((t) => t.kind === 'ceasefire')
      s = log(
        s,
        action,
        `${action.proposer} proposes ${isCeasefire ? 'a CEASEFIRE TREATY' : 'a treaty'} signed by ${treaty.signers.join(', ')}.`,
        action.proposer,
      )
      s = passDelegate(s)
      return finalize(s)
    }
    case 'CALL_MOTION': {
      const [id, ns] = nextId(s)
      s = ns
      const votes: Motion['votes'] = {}
      for (const c of s.countryIds) if (!getCountry(s, c).walkedOut) votes[c] = 'pending'
      const motion: Motion = {
        id: `motion-${id}`,
        proposer: action.proposer,
        kind: action.kind,
        description: action.description,
        votes,
      }
      s.pendingMotion = motion
      s = spendSession(s)
      s.consecutiveYields = 0
      s = log(s, action, `${action.proposer} calls motion: ${action.description}`, action.proposer)
      s = passDelegate(s)
      return finalize(s)
    }
    case 'VOTE_MOTION': {
      const m = requirePendingMotion(s)
      m.votes[action.from] = action.vote
      const votingCountries = s.countryIds.filter((countryId) => m.votes[countryId] !== undefined)
      const allVoted = votingCountries.every((countryId) => m.votes[countryId] !== 'pending')
      if (allVoted) {
        const passed = votingCountries.every((countryId) => m.votes[countryId] === 'aye')
        if (passed) {
          s = log(s, action, `MOTION PASSED: ${m.description}`)
          if (m.kind === 'open-refugee-corridor') {
            s.refugeeCorridorOpen = true
          } else if (m.kind === 'call-the-vote') {
            s.callTheVotePassed = true
          }
        } else {
          s = log(s, action, `Motion failed. Escalation +1.`)
          s.escalation += 1
        }
        s.pendingMotion = null
      } else {
        s = log(s, action, `${action.from} votes ${action.vote}.`, action.from)
      }
      return finalize(s)
    }
    case 'YIELD': {
      s = spendSession(s)
      s.consecutiveYields += 1
      s = log(s, action, `${action.from} yields.`, action.from)
      s = passDelegate(s)
      return finalize(s)
    }
    case 'WALK_OUT': {
      const c = getCountry(s, action.from)
      s.countries[action.from] = { ...c, walkedOut: true }
      s.escalation += 1
      s = log(s, action, `${action.from} WALKS OUT. Escalation +1.`, action.from)
      s = passDelegate(s)
      return finalize(s)
    }
    case 'ADJOURN_CONVENTION': {
      return finalize(beginMaintenance(s))
    }

    // ---- Maintenance -----------------------------------------------
    case 'M_MOBILIZE': {
      let c = getCountry(s, action.from)
      c = spendResources(c, { steel: 1, capital: 1 })
      c = { ...c, military: c.military + 1, unrest: c.unrest + 1, pendingCasualtyReduction: c.pendingCasualtyReduction + 1 }
      c = { ...c, maintenanceActionsTaken: c.maintenanceActionsTaken + 1 }
      s.countries[action.from] = c
      s = log(s, action, `${action.from} mobilizes.`, action.from)
      return finalize(s)
    }
    case 'M_INVEST': {
      let c = getCountry(s, action.from)
      c = spendResources(c, { capital: 2 })
      c = { ...c, pendingIncome: [...c.pendingIncome, { resource: action.resource, amount: 1 }] }
      c = { ...c, maintenanceActionsTaken: c.maintenanceActionsTaken + 1 }
      s.countries[action.from] = c
      s = log(s, action, `${action.from} invests in ${action.resource}.`, action.from)
      return finalize(s)
    }
    case 'M_AID': {
      let c = getCountry(s, action.from)
      c = spendResources(c, { wheat: 1, capital: 1 })
      c = { ...c, maintenanceActionsTaken: c.maintenanceActionsTaken + 1 }
      s.countries[action.from] = c
      if (action.target === 'corridor') s.humanitarianCorridor += 1
      s = log(s, action, `${action.from} sends aid to the ${action.target}.`, action.from)
      return finalize(s)
    }
    case 'M_INTELLIGENCE': {
      let c = getCountry(s, action.from)
      c = spendResources(c, { capital: 1 })
      c = { ...c, maintenanceActionsTaken: c.maintenanceActionsTaken + 1 }
      s.countries[action.from] = c
      s = log(s, action, `${action.from} runs intelligence (peeks top 2 crisis).`, action.from)
      return finalize(s)
    }
    case 'M_STAND_DOWN': {
      let c = getCountry(s, action.from)
      c = { ...c, military: Math.max(0, c.military - 1), unrest: Math.max(0, c.unrest - 1) }
      c = { ...c, maintenanceActionsTaken: c.maintenanceActionsTaken + 1 }
      s.countries[action.from] = c
      s = log(s, action, `${action.from} stands down.`, action.from)
      return finalize(s)
    }
    case 'M_USE_SPECIAL_ASSET': {
      let c = getCountry(s, action.from)
      const asset = c.id === 'aravell' ? 'northern-granaries' : c.id === 'tomerin' ? 'refineries' : null
      if (asset === 'northern-granaries') {
        c = spendResources(c, { wheat: 2 })
        c = gainResource(c, 'capital', 1)
      } else if (asset === 'refineries') {
        c = spendResources(c, { oil: 2 })
        c = gainResource(c, 'steel', 1)
      }
      c = { ...c, specialAssetUsedThisRound: true }
      s.countries[action.from] = c
      s = log(s, action, `${action.from} uses special asset.`, action.from)
      return finalize(s)
    }
    case 'M_DECLARE_DONE': {
      const c = getCountry(s, action.from)
      s.countries[action.from] = { ...c, maintenanceDone: true }
      s = log(s, action, `${action.from} declares maintenance done.`, action.from)
      // Auto-advance to escalation if all done
      if (s.countryIds.every((id) => getCountry(s, id).maintenanceDone)) {
        s.phase = 'escalation'
      }
      return finalize(s)
    }

    // ---- Escalation -------------------------------------------------
    case 'BEGIN_ESCALATION': {
      s.phase = 'escalation'
      return finalize(s)
    }
    case 'RESOLVE_CRISIS': {
      s.escalation += 1
      s.winterClock -= 1 // Cold Border: Winter Clock ticks down each Escalation Step
      const cardId = s.crisisDeck.shift()
      if (cardId) {
        const card = getCard(cardId)
        s.crisisDiscard.push(cardId)
        s = applyCardEffects(s, card.effects)
        s = log(s, action, `Crisis: ${card.title}`)
      }
      // Check twist trigger
      const scenario = SCENARIOS[s.scenarioId]
      if (!s.twistEnvelopeOpened && s.escalation >= scenario.twistEscalationTrigger) {
        s.twistEnvelopeOpened = true
        s.provocationsOpen = true
        s = log(s, { type: 'OPEN_TWIST_ENVELOPE' }, `TWIST ENVELOPE #0 OPENED — The Convoy arrives. Provocations open.`)
      }
      return finalize(s)
    }
    case 'RESOLVE_PROVOCATION': {
      if (!s.provocationsOpen) return finalize(s)
      const cardId = s.provocationDeck.shift()
      if (cardId) {
        const card = getCard(cardId)
        s.provocationDiscard.push(cardId)
        s = applyCardEffects(s, card.effects)
        s = log(s, action, `Provocation: ${card.title}`)
      }
      return finalize(s)
    }
    case 'OPEN_TWIST_ENVELOPE': {
      s.twistEnvelopeOpened = true
      s.provocationsOpen = true
      return finalize(s)
    }
    case 'ADVANCE_ROUND': {
      s.round += 1
      // Reset per-round flags
      for (const id of s.countryIds) {
        let c = getCountry(s, id)
        // Pending income from Invest pays out
        for (const inc of c.pendingIncome) c = gainResource(c, inc.resource, inc.amount)
        c = { ...c, pendingIncome: [] }
        // Casualty reduction from Mobilize
        c = { ...c, casualties: Math.max(0, c.casualties - c.pendingCasualtyReduction), pendingCasualtyReduction: 0 }
        // Maintenance flags reset
        c = { ...c, maintenanceActionsTaken: 0, maintenanceDone: false, specialAssetUsedThisRound: false, walkedOut: false }
        s.countries[id] = c
      }
      // Resolve scheduled treaty transfers due this round (currentRound — already incremented)
      for (const t of s.treaties) {
        if (t.status !== 'binding') continue
        for (const term of t.terms) {
          if (term.kind === 'transfer' && term.dueRound === s.round) {
            const from = getCountry(s, term.from)
            const to = getCountry(s, term.to)
            if (from.resources[term.resource] >= term.amount) {
              s.countries[term.from] = spendResources(from, { [term.resource]: term.amount })
              s.countries[term.to] = gainResource(to, term.resource, term.amount)
            } else {
              // Involuntary breach
              t.status = 'broken-involuntary'
              s.brokenTreaties.push({ ...t })
              s.escalation += 1
              s = log(s, { type: 'ADVANCE_ROUND' }, `Treaty ${t.id} broken (involuntary).`)
            }
          }
        }
      }
      // Rotate first delegate
      const idx = s.delegateOrder.indexOf(s.firstDelegate)
      s.firstDelegate = s.delegateOrder[(idx + 1) % s.delegateOrder.length]
      s.activeDelegate = s.firstDelegate
      // Refill session track
      const scenario = SCENARIOS[s.scenarioId]
      s.sessionTrack = scenario.sessionPerRound
      s.sessionMax = scenario.sessionPerRound
      s.consecutiveYields = 0
      s.phase = 'convention'
      return finalize(s)
    }

    // ---- Debug ------------------------------------------------------
    case 'DEBUG_PATCH_COUNTRY': {
      const c = getCountry(s, action.country)
      const { resources: resPatch, ...rest } = action.patch
      const next: CountryState = { ...c, ...rest }
      if (resPatch) next.resources = { ...c.resources, ...resPatch }
      s.countries[action.country] = next
      s = log(s, action, `[debug] patched ${action.country}`)
      return finalize(s)
    }
    case 'DEBUG_SET_PHASE':
      s.phase = action.phase
      return finalize(s)
    case 'DEBUG_SET_ESCALATION':
      s.escalation = action.value
      return finalize(s)
    case 'DEBUG_TRIGGER_TWIST':
      s.twistEnvelopeOpened = true
      s.provocationsOpen = true
      return finalize(s)
  }
}

// =====================================================================
// Helpers
// =====================================================================

function beginMaintenance(s: GameState): GameState {
  s.phase = 'maintenance'
  for (const id of s.countryIds) {
    const c = getCountry(s, id)
    s.countries[id] = { ...c, maintenanceActionsTaken: 0, maintenanceDone: false }
  }
  return s
}

function applyCardEffects(s: GameState, effects: Effect[]): GameState {
  for (const e of effects) {
    switch (e.kind) {
      case 'unrest-all':
        for (const id of s.countryIds) {
          const c = getCountry(s, id)
          s.countries[id] = { ...c, unrest: Math.max(0, c.unrest + e.amount) }
        }
        break
      case 'unrest-target':
        for (const id of s.countryIds) {
          const c = getCountry(s, id)
          s.countries[id] = { ...c, unrest: Math.max(0, c.unrest + e.amount) }
        }
        break
      case 'casualty-all':
        for (const id of s.countryIds) {
          const c = getCountry(s, id)
          s.countries[id] = { ...c, casualties: Math.max(0, c.casualties + e.amount) }
        }
        break
      case 'casualty-target': {
        let target = s.countryIds[0]
        let max = -Infinity
        for (const id of s.countryIds) {
          const c = getCountry(s, id)
          if (c.military > max) {
            max = c.military
            target = id
          }
        }
        const c = getCountry(s, target)
        s.countries[target] = { ...c, casualties: c.casualties + e.amount }
        break
      }
      case 'oil-all':
        for (const id of s.countryIds) {
          const c = getCountry(s, id)
          s.countries[id] = { ...c, resources: { ...c.resources, oil: Math.max(0, c.resources.oil + e.amount) } }
        }
        break
      case 'wheat-all':
        for (const id of s.countryIds) {
          const c = getCountry(s, id)
          s.countries[id] = { ...c, resources: { ...c.resources, wheat: Math.max(0, c.resources.wheat + e.amount) } }
        }
        break
      case 'capital-all':
        for (const id of s.countryIds) {
          const c = getCountry(s, id)
          s.countries[id] = { ...c, resources: { ...c.resources, capital: Math.max(0, c.resources.capital + e.amount) } }
        }
        break
      case 'humanitarian-corridor':
        s.humanitarianCorridor = Math.max(0, s.humanitarianCorridor + e.amount)
        break
      case 'escalation':
        s.escalation += e.amount
        break
      case 'narrative':
      case 'convoy-warning':
      case 'open-provocations':
        break
    }
  }
  return s
}

function finalize(s: GameState): GameState {
  s = checkAndApplyRedLines(s)
  // Convention auto-adjourn conditions
  if (s.phase === 'convention') {
    if (s.sessionTrack <= 0 || s.consecutiveYields >= s.delegateOrder.length) {
      s = beginMaintenance(s)
    }
  }
  // Game-over check
  if (!s.ending) {
    const ending = resolveEnding(s)
    if (ending) {
      s.ending = ending
      s.phase = 'ended'
    }
  }
  return runInvariants(s)
}
