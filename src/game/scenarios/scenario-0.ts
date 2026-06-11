import type { CountryId, CountryState, EventCard, GlobalDisasterCard, ResourceBag, ScenarioId } from '../types'

export type ScenarioDefinition = {
  id: ScenarioId
  name: string
  playerCount: number
  maxRounds: number
  firstPlayer: CountryId
  startingRefugeePool: number
  startingGlobalUnrest: number
  countries: CountryId[]
  militaryLossBase: Record<number, number>
  briefing: string
  endings: {
    victory: string
    collapse: string
    finalRound: string
  }
}

export const RESOURCE_LABELS: Record<keyof ResourceBag, string> = {
  capital: 'Capital',
  wheat: 'Wheat',
  steel: 'Steel',
  oil: 'Oil',
}

export const COUNTRY_DEFINITIONS: Record<CountryId, CountryState> = {
  aravell: {
    id: 'aravell',
    name: 'Aravell',
    subtitle: 'The industrial north',
    publicPressure:
      'Aravell is likely to need Oil. It can survive a shortage for a little while, but it cannot make peace if the country believes the government let the lights go out.',
    resources: { capital: 3, wheat: 4, steel: 3, oil: 1 },
    civilianPopulation: 8,
    military: 5,
    treatyTokenRevealed: false,
    hiddenWin: 'You may reveal your Treaty Token during the Need Step if you have at least 2 Oil and at least 2 Capital.',
    hiddenLose: 'If your Oil reaches 0 at any point, the group loses.',
    revealedConditions: {},
  },
  tomerin: {
    id: 'tomerin',
    name: 'Tomerin',
    subtitle: 'The resource-rich south',
    publicPressure:
      'Tomerin is likely to need Wheat. It can provide Oil, but every concession will be judged by a public already near panic.',
    resources: { capital: 3, wheat: 1, steel: 2, oil: 4 },
    civilianPopulation: 8,
    military: 5,
    treatyTokenRevealed: false,
    hiddenWin:
      'You may reveal your Treaty Token during the Need Step if you have at least 3 Wheat and Global Unrest is 4 or lower.',
    hiddenLose: 'If Global Unrest reaches 6 at any point, the group loses.',
    revealedConditions: {},
  },
}

export const EVENT_CARDS: EventCard[] = [
  {
    id: 'lose-wheat-production',
    title: 'Lose 1 Wheat Production',
    kind: 'lose-resource',
    resource: 'wheat',
    count: 3,
    text: 'Lose 1 Wheat. This is the v1 fallback for scenarios without production tracks.',
  },
  {
    id: 'lose-oil-production',
    title: 'Lose 1 Oil Production',
    kind: 'lose-resource',
    resource: 'oil',
    count: 3,
    text: 'Lose 1 Oil. This is the v1 fallback for scenarios without production tracks.',
  },
  {
    id: 'lose-steel-production',
    title: 'Lose 1 Steel Production',
    kind: 'lose-resource',
    resource: 'steel',
    count: 3,
    text: 'Lose 1 Steel. This is the v1 fallback for scenarios without production tracks.',
  },
  {
    id: 'lose-capital-production',
    title: 'Lose 1 Capital Production',
    kind: 'lose-resource',
    resource: 'capital',
    count: 3,
    text: 'Lose 1 Capital. This is the v1 fallback for scenarios without production tracks.',
  },
  {
    id: 'population-to-refugees',
    title: 'Move 2 Population to the Refugee Pool',
    kind: 'population-to-refugees',
    amount: 2,
    count: 6,
    text: 'Move up to 2 Civilian Population from your country to the Refugee Pool.',
  },
  {
    id: 'global-unrest-up',
    title: 'Move Global Unrest +1',
    kind: 'global-unrest',
    amount: 1,
    count: 6,
    text: 'Increase Global Unrest by 1.',
  },
  {
    id: 'global-unrest-down',
    title: 'Move Global Unrest -1',
    kind: 'global-unrest',
    amount: -1,
    count: 4,
    text: 'Decrease Global Unrest by 1, to a minimum of 0.',
  },
  {
    id: 'military-and-other-population',
    title: "Lose 1 Military and Displace Another Player's Population",
    kind: 'military-and-other-population-to-refugees',
    count: 4,
    text: "Lose 1 Military. Move 1 Civilian Population from the other player's country to the Refugee Pool.",
  },
  {
    id: 'upgrade-1-resource',
    title: 'Upgrade 1 Resource',
    kind: 'upgrade',
    amount: 1,
    count: 8,
    text: 'Choose one resource type and upgrade any number of cubes of that type to the next tier resource.',
  },
  {
    id: 'upgrade-2-resources',
    title: 'Upgrade 2 Resources',
    kind: 'upgrade',
    amount: 2,
    count: 4,
    text: 'Resolve up to two upgrade choices. The second choice may upgrade cubes created by the first.',
  },
  {
    id: 'gain-1-resource',
    title: 'Gain 1 of Any Resource',
    kind: 'gain-resources',
    amount: 1,
    count: 10,
    text: 'Gain 1 resource cube of your choice.',
  },
  {
    id: 'gain-2-resources',
    title: 'Gain 2 of Any Resources',
    kind: 'gain-resources',
    amount: 2,
    count: 4,
    text: 'Gain 2 resource cubes in any distribution.',
  },
  {
    id: 'reveal-hidden-condition',
    title: 'Reveal a Hidden Condition',
    kind: 'reveal-condition',
    count: 2,
    text: 'Lose 1 Civilian Population or Military to show another player either your hidden win or hidden lose condition.',
  },
]

export const GLOBAL_DISASTERS: GlobalDisasterCard[] = [
  {
    id: 'famine',
    title: 'Famine',
    kind: 'famine',
    requirement: 5,
    resource: 'wheat',
    text: 'The table must contribute 5 Wheat during Resolution.',
  },
  {
    id: 'energy-crisis',
    title: 'Energy Crisis',
    kind: 'energy-crisis',
    requirement: 5,
    resource: 'oil',
    text: 'The table must contribute 5 Oil during Resolution.',
  },
  {
    id: 'stock-market-crash',
    title: 'Stock Market Crash',
    kind: 'stock-market-crash',
    requirement: 5,
    resource: 'capital',
    text: 'The table must contribute 5 Capital during Resolution.',
  },
  {
    id: 'pandemic',
    title: 'Pandemic',
    kind: 'pandemic',
    requirement: 8,
    text: 'The table must contribute 8 Population using Civilian Population and/or Military.',
  },
]

export const COLD_BORDER: ScenarioDefinition = {
  id: 'cold-border',
  name: 'Scenario 0 - The Cold Border',
  playerCount: 2,
  maxRounds: 6,
  firstPlayer: 'aravell',
  startingRefugeePool: 4,
  startingGlobalUnrest: 3,
  countries: ['aravell', 'tomerin'],
  militaryLossBase: {
    1: 3,
    2: 3,
    3: 4,
    4: 4,
    5: 5,
    6: 6,
  },
  briefing:
    'The war began in the Vellan Pass when two patrols met in bad weather and each side claimed the other fired first.\n\nMonths later, the border towns are exhausted. The hospitals are short on food and fuel. A refugee column waits on the southern road. Generals on both sides still argue that one more push will make the next negotiation easier.\n\nYou are not generals. You are diplomats.\n\nAravell and Tomerin both know the war has to end. Neither country can afford to look like it surrendered. Each of you has a private political line you cannot cross, and each of you needs something the other country can help provide.\n\nThe war can still end in a room. It will not end by accident.',
  endings: {
    victory:
      'The signatures are not dramatic. No one cheers. The border radios go quiet one station at a time, and for the first time in months the silence is not frightening.\n\nIn Aravell, the factories stay lit. In Tomerin, bread lines shorten instead of spreading. The refugee road opens before the next storm.\n\nThe war ends because both countries found enough to survive peace.',
    collapse:
      'The room keeps talking after the decision has already been made elsewhere.\n\nA ministry fails. A regiment breaks. A city goes dark. A column of refugees moves one road farther from home.\n\nThe negotiators did not refuse peace. They simply ran out of country before they could sign it.',
    finalRound:
      'By morning, both delegations know the shape of the agreement they should have made.\n\nIt is clear in hindsight. The grain should have moved earlier. The fuel should not have been held back. Someone should have said the dangerous thing out loud before the final session.\n\nThe war continues, not because peace was impossible, but because it arrived one round too late.',
  },
}

export const SCENARIOS: Record<ScenarioId, ScenarioDefinition> = {
  'cold-border': COLD_BORDER,
}

export function getEventCard(id: string): EventCard {
  const card = EVENT_CARDS.find((candidate) => candidate.id === id)
  if (!card) throw new Error(`Unknown event card: ${id}`)
  return card
}

export function getGlobalDisasterCard(id: string): GlobalDisasterCard {
  const card = GLOBAL_DISASTERS.find((candidate) => candidate.id === id)
  if (!card) throw new Error(`Unknown Global Disaster card: ${id}`)
  return card
}

export function buildEventDeckManifest(): string[] {
  return EVENT_CARDS.flatMap((card) => Array.from({ length: card.count }, () => card.id))
}

export function buildColdBorderDisasterDeckManifest(): string[] {
  return ['famine', 'famine', 'energy-crisis', 'energy-crisis', 'stock-market-crash', 'pandemic']
}
