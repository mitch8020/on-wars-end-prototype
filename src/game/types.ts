// Single source of truth for the game state shape.
// Everything here must be JSON-serializable.

export const COUNTRY_IDS = ['aravell', 'tomerin', 'halvern', 'korral', 'sevasti', 'drun'] as const
export type CountryId = (typeof COUNTRY_IDS)[number]
export type PlayerId = string // hotseat: same as CountryId for v0.1

export const RESOURCES = ['wheat', 'oil', 'steel', 'capital'] as const
export type Resource = (typeof RESOURCES)[number]
export type ResourceBag = Record<Resource, number>

export const PHASES = ['setup', 'convention', 'maintenance', 'escalation', 'ended'] as const
export type Phase = (typeof PHASES)[number]

export type CountryState = {
  id: CountryId
  name: string
  flavor: string
  resources: ResourceBag
  unrest: number
  casualties: number
  military: number
  treatyTokens: number
  walkedOut: boolean
  // Maintenance phase tracking
  maintenanceActionsTaken: number
  maintenanceDone: boolean
  // Special asset (e.g. Northern Granaries) — once per round
  specialAssetUsedThisRound: boolean
  // Red line
  redLine: RedLine
  redLineCrossed: boolean
  redLineCrossedReason?: string
  // Income owed (Invest action defers a resource to next round)
  pendingIncome: Array<{ resource: Resource; amount: number }>
  // Mobilize: casualty reduction owed next round
  pendingCasualtyReduction: number
}

export type RedLine = {
  // Description shown to the owning player only.
  description: string
  // Public fiction-language hint visible to all.
  publicHint: string
  // Mechanical predicate id; see conditions.ts
  kind:
    | 'oil-zero'
    | 'unrest-at-least-5'
    | 'casualties-at-least-6'
    | 'capital-zero'
    | 'eastern-provinces-fall' // stub
}

export type OfferTermInput = {
  // structured terms — used in Phase B mechanically
  transfers: Array<{ from: CountryId; to: CountryId; resource: Resource; amount: number; dueRound: number | 'immediate' }>
  // freeform note (in-fiction)
  note: string
}

export type Offer = {
  id: string
  proposer: CountryId
  named: CountryId[] // who must respond
  terms: OfferTermInput
  duration: 'immediate' | 'this-round' | 'until-fulfilled'
  status: 'pending' | 'accepted' | 'declined' | 'failed'
  responses: Partial<Record<CountryId, 'pending' | 'accept' | 'decline' | 'counter'>>
  counterChain: number // how many counters so far in this chain
  parentOfferId?: string
}

export type TreatyTerm =
  | { kind: 'transfer'; from: CountryId; to: CountryId; resource: Resource; amount: number; dueRound: number }
  | { kind: 'ceasefire'; parties: CountryId[] }
  | { kind: 'corridor-aid-commitment'; by: CountryId; amount: number; dueRound: number }
  | { kind: 'note'; text: string }

export type Treaty = {
  id: string
  signers: CountryId[]
  terms: TreatyTerm[]
  note: string // freeform written-on-card text
  signedRound: number
  status: 'binding' | 'fulfilled' | 'broken-voluntary' | 'broken-involuntary'
}

export const MOTION_KINDS = ['open-refugee-corridor', 'call-the-vote', 'recognize-border', 'custom'] as const
export type MotionKind = (typeof MOTION_KINDS)[number]

export type Motion = {
  id: string
  proposer: CountryId
  kind: MotionKind
  description: string
  votes: Partial<Record<CountryId, 'pending' | 'aye' | 'nay'>>
}

export type CrisisCard = {
  id: string
  title: string
  body: string
  // simple effect tags resolved in escalation step
  effects: Effect[]
}

export type Effect =
  | { kind: 'unrest-all'; amount: number }
  | { kind: 'unrest-target'; target: 'highest-military' | 'lowest-capital' | 'all'; amount: number }
  | { kind: 'casualty-all'; amount: number }
  | { kind: 'casualty-target'; target: 'highest-military'; amount: number }
  | { kind: 'oil-all'; amount: number }
  | { kind: 'wheat-all'; amount: number }
  | { kind: 'capital-all'; amount: number }
  | { kind: 'humanitarian-corridor'; amount: number }
  | { kind: 'escalation'; amount: number }
  | { kind: 'narrative'; text: string }
  | { kind: 'convoy-warning' } // foreshadowing only
  | { kind: 'open-provocations' } // narrative — twist envelope handles real opening

export type Ending = {
  result: 'victory' | 'stalemate' | 'defeat' | 'partial'
  reason: string
  epilogueId: string
}

export type ScenarioId = 'cold-border'

export type GameState = {
  scenarioId: ScenarioId
  seed: number
  rngState: number
  round: number
  maxRounds: number
  phase: Phase
  // Convention
  firstDelegate: CountryId
  activeDelegate: CountryId
  delegateOrder: CountryId[]
  sessionTrack: number
  sessionMax: number
  consecutiveYields: number
  pendingOffer: Offer | null
  pendingMotion: Motion | null
  // Tracks
  escalation: number
  winterClock: number // for Cold Border: separate marker counting down from 10
  humanitarianCorridor: number
  refugeeCorridorOpen: boolean
  callTheVotePassed: boolean
  // Countries
  countries: Partial<Record<CountryId, CountryState>>
  countryIds: CountryId[]
  // Treaties
  treaties: Treaty[]
  brokenTreaties: Treaty[]
  // Decks
  crisisDeck: string[] // card ids, top = index 0
  crisisDiscard: string[]
  provocationDeck: string[]
  provocationDiscard: string[]
  provocationsOpen: boolean
  // Twist
  twistEnvelopeOpened: boolean
  // Log
  log: ActionLogEntry[]
  // Resolution
  ending: Ending | null
  // ID generator
  nextId: number
}

export type ActionLogEntry = {
  index: number
  round: number
  phase: Phase
  actor?: CountryId
  action: Action
  summary: string
}

// =====================================================================
// Actions
// =====================================================================

export type Action =
  // Setup
  | { type: 'NEW_GAME'; scenarioId: ScenarioId; seed: number }
  // Convention
  | { type: 'TABLE_OFFER'; proposer: CountryId; named: CountryId[]; terms: OfferTermInput; duration: Offer['duration'] }
  | { type: 'COUNTER_OFFER'; from: CountryId; terms: OfferTermInput; duration: Offer['duration'] }
  | { type: 'RESPOND_OFFER'; from: CountryId; response: 'accept' | 'decline' }
  | { type: 'PROPOSE_TREATY'; proposer: CountryId; signers: CountryId[]; terms: TreatyTerm[]; note: string }
  | { type: 'CALL_MOTION'; proposer: CountryId; kind: MotionKind; description: string }
  | { type: 'VOTE_MOTION'; from: CountryId; vote: 'aye' | 'nay' }
  | { type: 'YIELD'; from: CountryId }
  | { type: 'WALK_OUT'; from: CountryId }
  | { type: 'ADJOURN_CONVENTION' }
  // Maintenance
  | { type: 'M_MOBILIZE'; from: CountryId }
  | { type: 'M_INVEST'; from: CountryId; resource: Resource }
  | { type: 'M_AID'; from: CountryId; target: 'self' | 'corridor' }
  | { type: 'M_INTELLIGENCE'; from: CountryId }
  | { type: 'M_STAND_DOWN'; from: CountryId }
  | { type: 'M_USE_SPECIAL_ASSET'; from: CountryId }
  | { type: 'M_DECLARE_DONE'; from: CountryId }
  // Escalation
  | { type: 'BEGIN_ESCALATION' }
  | { type: 'RESOLVE_CRISIS' }
  | { type: 'RESOLVE_PROVOCATION' }
  | { type: 'OPEN_TWIST_ENVELOPE' }
  | { type: 'ADVANCE_ROUND' }
  // Debug
  | {
      type: 'DEBUG_PATCH_COUNTRY'
      country: CountryId
      patch: Partial<Pick<CountryState, 'unrest' | 'casualties' | 'military' | 'treatyTokens' | 'redLineCrossed'>> & {
        resources?: Partial<ResourceBag>
      }
    }
  | { type: 'DEBUG_SET_PHASE'; phase: Phase }
  | { type: 'DEBUG_SET_ESCALATION'; value: number }
  | { type: 'DEBUG_TRIGGER_TWIST' }

export type CanResult = true | { reason: string }

export function isCountryId(value: string): value is CountryId {
  return COUNTRY_IDS.includes(value as CountryId)
}

export function isResource(value: string): value is Resource {
  return RESOURCES.includes(value as Resource)
}

export function isPhase(value: string): value is Phase {
  return PHASES.includes(value as Phase)
}

export function isMotionKind(value: string): value is MotionKind {
  return MOTION_KINDS.includes(value as MotionKind)
}
