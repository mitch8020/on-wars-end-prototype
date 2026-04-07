import type { CountryId, CountryState, RedLine } from '../types'

export type CountryDef = Omit<
  CountryState,
  | 'maintenanceActionsTaken'
  | 'maintenanceDone'
  | 'specialAssetUsedThisRound'
  | 'walkedOut'
  | 'redLineCrossed'
  | 'redLineCrossedReason'
  | 'pendingIncome'
  | 'pendingCasualtyReduction'
> & {
  specialAsset?: SpecialAssetId
}

export type SpecialAssetId = 'northern-granaries' | 'refineries'

const ARAVELL_RED: RedLine = {
  description:
    'If your Oil reserves reach 0 at any point during the game, your government falls before any treaty can be ratified.',
  publicHint: 'Aravell cannot survive a fuel collapse.',
  kind: 'oil-zero',
}

const TOMERIN_RED: RedLine = {
  description:
    'If your Unrest reaches 5 at any point during the game, the army will be asked to choose sides and your coalition falls.',
  publicHint: 'Tomerin is one protest from a coup.',
  kind: 'unrest-at-least-5',
}

export const COUNTRIES: Partial<Record<CountryId, CountryDef>> = {
  aravell: {
    id: 'aravell',
    name: 'Aravell',
    flavor: 'The industrial north — strong factories, deep grain, dependent on imported fuel.',
    resources: { wheat: 4, oil: 1, steel: 3, capital: 3 },
    unrest: 1,
    casualties: 0,
    military: 2,
    treatyTokens: 3,
    redLine: ARAVELL_RED,
    specialAsset: 'northern-granaries',
  },
  tomerin: {
    id: 'tomerin',
    name: 'Tomerin',
    flavor: 'The resource-rich south — rich oilfields, fragile capital, loyal army.',
    resources: { wheat: 1, oil: 4, steel: 2, capital: 3 },
    unrest: 2,
    casualties: 0,
    military: 2,
    treatyTokens: 3,
    redLine: TOMERIN_RED,
    specialAsset: 'refineries',
  },
}

export const SPECIAL_ASSETS: Record<SpecialAssetId, { name: string; describe: string; cost: string; gain: string }> = {
  'northern-granaries': {
    name: 'The Northern Granaries',
    describe: 'Once per round in Phase B, convert 2 Wheat into 1 Capital.',
    cost: '2 Wheat',
    gain: '1 Capital',
  },
  refineries: {
    name: 'The Refineries',
    describe: 'Once per round in Phase B, convert 2 Oil into 1 Steel.',
    cost: '2 Oil',
    gain: '1 Steel',
  },
}

export function getSpecialAsset(country: CountryId): SpecialAssetId | undefined {
  return COUNTRIES[country]?.specialAsset
}
