export const RULES_VERSION = 'v1.0' as const

export const COUNTRY_IDS = ['aravell', 'tomerin'] as const
export type CountryId = (typeof COUNTRY_IDS)[number]

export const RESOURCES = ['capital', 'wheat', 'steel', 'oil'] as const
export type Resource = (typeof RESOURCES)[number]
export type ResourceBag = Record<Resource, number>

export const PHASES = ['maintenance', 'resolution', 'negotiation', 'ended'] as const
export type Phase = (typeof PHASES)[number]

export const NEGOTIATION_STEPS = ['need', 'offer', 'claim'] as const
export type NegotiationStep = (typeof NEGOTIATION_STEPS)[number]

export type ScenarioId = 'cold-border'
export type ConditionKind = 'win' | 'lose'
export type PopulationSource = 'civilianPopulation' | 'military'

export type CountryState = {
  id: CountryId
  name: string
  subtitle: string
  publicPressure: string
  resources: ResourceBag
  civilianPopulation: number
  military: number
  treatyTokenRevealed: boolean
  hiddenWin: string
  hiddenLose: string
  revealedConditions: Partial<Record<CountryId, ConditionKind[]>>
}

export type EventCardKind =
  | 'lose-resource'
  | 'population-to-refugees'
  | 'global-unrest'
  | 'military-and-other-population-to-refugees'
  | 'upgrade'
  | 'gain-resources'
  | 'reveal-condition'

export type EventCard = {
  id: string
  title: string
  kind: EventCardKind
  resource?: Resource
  amount?: number
  count: number
  text: string
}

export type GlobalDisasterKind = 'famine' | 'energy-crisis' | 'stock-market-crash' | 'pandemic'

export type GlobalDisasterCard = {
  id: string
  title: string
  kind: GlobalDisasterKind
  requirement: number
  resource?: Resource
  text: string
}

export type UpgradeChoice = {
  from: Resource
  amount: number
}

export type EventChoice =
  | { kind: 'none' }
  | { kind: 'gain'; resources: ResourceBag }
  | { kind: 'upgrade'; choices: UpgradeChoice[] }
  | { kind: 'target-country'; target: CountryId }
  | { kind: 'reveal-condition'; target: CountryId; payWith: PopulationSource; condition: ConditionKind }

export type MaintenanceAction =
  | { kind: 'skip' }
  | { kind: 'mobilize' }
  | { kind: 'invest'; resource: Exclude<Resource, 'capital'> }
  | { kind: 'aid' }
  | { kind: 'trade'; from: Resource; to: Resource; amount: number }

export type ResolutionPayment = {
  resources: ResourceBag
  civilianPopulation: number
  military: number
}

export type ResolutionContribution = {
  country: CountryId
  militaryLoss: number
  disaster: ResolutionPayment
}

export type NegotiationNeed =
  | { kind: 'resource'; resource: Resource }
  | { kind: 'treaty-token' }

export type ActionLogEntry = {
  index: number
  round: number
  phase: Phase
  actor?: CountryId
  summary: string
}

export type Ending = {
  result: 'victory' | 'defeat'
  reason: string
  epilogue: string
}

export type GameState = {
  rulesVersion: typeof RULES_VERSION
  scenarioId: ScenarioId
  seed: number
  rngState: number
  round: number
  maxRounds: number
  phase: Phase
  firstPlayer: CountryId
  activeCountry: CountryId
  countryOrder: CountryId[]
  countries: Record<CountryId, CountryState>
  refugeePool: number
  globalUnrest: number
  eventDeck: string[]
  eventDiscard: string[]
  hands: Record<CountryId, string[]>
  globalDisasterDeck: string[]
  globalDisasterDiscard: string[]
  currentDisaster: GlobalDisasterCard | null
  maintenanceTurnsTaken: Record<CountryId, number>
  resolutionContributions: Partial<Record<CountryId, ResolutionContribution>>
  negotiationStep: NegotiationStep | null
  negotiationNeeds: Partial<Record<CountryId, NegotiationNeed>>
  negotiationOffers: Partial<Record<CountryId, ResourceBag>>
  negotiationClaims: Partial<Record<CountryId, ResourceBag>>
  collectivePool: ResourceBag
  ending: Ending | null
  log: ActionLogEntry[]
}

export type CountryView = Omit<CountryState, 'hiddenWin' | 'hiddenLose' | 'revealedConditions'> & {
  hiddenWin?: string
  hiddenLose?: string
  revealedToViewer: ConditionKind[]
  canRevealTreatyToken: boolean
}

export type GameView = Omit<GameState, 'countries' | 'hands'> & {
  countries: Record<CountryId, CountryView>
  hand: EventCard[]
  viewerCountry: CountryId | null
}

export type Action =
  | { type: 'NEW_GAME'; scenarioId: ScenarioId; seed: number }
  | {
      type: 'TAKE_MAINTENANCE_TURN'
      country: CountryId
      eventCardId: string
      eventChoice: EventChoice
      maintenanceAction: MaintenanceAction
    }
  | { type: 'SUBMIT_RESOLUTION_CONTRIBUTION'; country: CountryId; militaryLoss: number; disaster: ResolutionPayment }
  | { type: 'DECLARE_NEED'; country: CountryId; resource: Resource }
  | { type: 'REVEAL_TREATY_TOKEN'; country: CountryId }
  | { type: 'OFFER_RESOURCES'; country: CountryId; resources: ResourceBag }
  | { type: 'CLAIM_RESOURCES'; country: CountryId; resources: ResourceBag }
  | { type: 'DEBUG_PATCH_STATE'; patch: Partial<Pick<GameState, 'round' | 'globalUnrest' | 'refugeePool' | 'phase'>> }
  | { type: 'DEBUG_PATCH_COUNTRY'; country: CountryId; resources?: Partial<ResourceBag>; civilianPopulation?: number; military?: number }

export type CanResult = true | { reason: string }

export function emptyResourceBag(): ResourceBag {
  return { capital: 0, wheat: 0, steel: 0, oil: 0 }
}

export function isCountryId(value: string): value is CountryId {
  return COUNTRY_IDS.includes(value as CountryId)
}

export function isResource(value: string): value is Resource {
  return RESOURCES.includes(value as Resource)
}

export function isScenarioId(value: string): value is ScenarioId {
  return value === 'cold-border'
}
