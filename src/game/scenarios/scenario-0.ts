import type { CountryId, ScenarioId } from '../types'
import { TUTORIAL_CRISIS, CONVOY_CARD_ID } from './crisis-tutorial'
import { PROVOCATIONS } from './provocations'

export type ScenarioDef = {
  id: ScenarioId
  name: string
  briefing: string
  countries: CountryId[]
  maxRounds: number
  startingEscalation: number
  startingWinterClock: number
  sessionPerRound: number
  treatyTokensPer: number
  belligerents: CountryId[][] // pairs that need ceasefire
  humanitarianFloor: number
  casualtyMax: number // per country
  twistEscalationTrigger: number
  crisisDeckIds: string[] // ordered top->bottom (after seeding)
  provocationDeckIds: string[]
  epilogues: Record<string, string>
}

// Build the deck per the scenario's setup procedure §3.5:
// "Take 8 tutorial cards. Shuffle. Set top 3 aside. Slide [CONVOY] to position 4 from top.
//  Place the 3 set-aside cards back on top in original order."
// We replicate this deterministically (no shuffle, ordered fixed) so the prototype is reproducible
// regardless of seed: the Convoy *will* sit at position 4 (index 3).
function buildScenarioDeck(): string[] {
  const ids = TUTORIAL_CRISIS.map((c) => c.id)
  // Fixed ordering: [card0, card1, card2, CONVOY, card3, card4, card5, card6]
  const without = ids.filter((id) => id !== CONVOY_CARD_ID)
  if (without.length !== 7) throw new Error('Tutorial crisis deck is missing cards.')
  return [without[0], without[1], without[2], CONVOY_CARD_ID, without[3], without[4], without[5], without[6]]
}

export const SCENARIO_COLD_BORDER: ScenarioDef = {
  id: 'cold-border',
  name: 'The Cold Border',
  briefing: `You stand at a window on the eleventh floor of a government hotel in a neutral city neither of you would have chosen. Outside, snow has been falling since the morning. Across the table sits the only other person in the building who can end this war, and you have not met them before today.

Eleven months ago a patrol of yours and a patrol of theirs met by accident in a pass through the Vellan Mountains. Each side fired first. Each side has been firing first ever since.

Your generals want one more season. Your treasury is begging you to come home with anything signed. The hospitals in the border towns ran out of clean linen four days ago.

Your advisor sets a folder in front of you. "Three concessions you can make," she says. "Two you cannot. The minister was very clear."

Winter is coming faster than the war.`,
  countries: ['aravell', 'tomerin'],
  maxRounds: 6,
  startingEscalation: 2,
  startingWinterClock: 10,
  sessionPerRound: 4, // tutorial special: fixed at 4 (= n+2 for n=2 anyway)
  treatyTokensPer: 3,
  belligerents: [['aravell', 'tomerin']],
  humanitarianFloor: 3,
  casualtyMax: 4,
  twistEscalationTrigger: 6,
  crisisDeckIds: buildScenarioDeck(),
  provocationDeckIds: PROVOCATIONS.map((p) => p.id),
  epilogues: {
    victory: `The Ceasefire is signed at four in the morning, in a hand both of you have to steady on the table to keep from shaking. There is no ceremony. There is no photograph. The radio operator at the border post puts down the receiver, walks outside, and lights a cigarette in the snow.

In the southern pass, the refugee column begins to move again. The Vellan road is open. The hospitals in the border towns will not run out of linen this week. The Convoy, whoever it was, has turned around — there is nothing left for it to escalate.

The war ended in a room. And both of you walked out of it.`,
    stalemate: `The signatures are on the page. The pen is set down. The radiator clicks once and stops.

Outside the room, the news has already arrived from the other capital. The treaty is still a treaty. The country that signed it is no longer the country that has to keep it. In a month the new government will denounce it. In six months the war will start again under a different name.

Both of you stand and shake hands. Neither of you looks at the other.

The shared conditions held. The country could not.`,
    'partial-no-corridor': `The Ceasefire is signed. The fighting will stop in the pass. The hospitals will get linen by Tuesday.

The refugee column on the southern road did not get an answer. The corridor was never opened. By the time anyone at the table thought to call the Motion, there were not enough Session steps left in any Convention to pass it.

A win, technically.`,
    'defeat-winter': `The radio cuts out around three in the morning and never comes back. The last word from the border post is *snow*. By dawn the Vellan Pass is impassable in both directions. The refugee column on the southern road has stopped moving.

The war does not end this winter. It does not end next winter either.`,
    'defeat-capital': `The economic ministry calls at five in the morning. By the time you have the receiver to your ear, your treasurer is already crying. The country across the table is, in this moment, doing better than yours. That is going to be very difficult to explain at home.`,
    'defeat-tokens': `Six gold seals lie on the table between you. None of them are on a Ceasefire. There were promises to ship grain. There were promises to ship fuel. There was a promise about a refugee road. There was no promise about ending the war.`,
    'defeat-rounds': `The folder is closed. The room is given back to whatever delegation needs it next. The war you came here to end is now someone else's war to end, later, with worse weather.`,
  },
}

export const SCENARIOS: Record<ScenarioId, ScenarioDef> = {
  'cold-border': SCENARIO_COLD_BORDER,
}

export function isScenarioId(value: string): value is ScenarioId {
  return value in SCENARIOS
}
