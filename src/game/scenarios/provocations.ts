import type { CrisisCard } from '../types'

// Provocation deck — opened only after Twist Envelope #0 fires.
// In v0.1 they share the CrisisCard shape; the reducer flags them via deck-of-origin.
export const PROVOCATIONS: CrisisCard[] = [
  {
    id: 'prov-mortar-on-the-corridor',
    title: 'Mortar on the Corridor',
    body: 'A shell from no one nation lands in the refugee road. The convoy keeps moving.',
    effects: [{ kind: 'humanitarian-corridor', amount: -1 }, { kind: 'casualty-all', amount: 1 }],
  },
  {
    id: 'prov-pipeline-sabotage',
    title: 'Pipeline Sabotage',
    body: 'A pipeline neither army owns goes up at midnight. The flame is visible from both capitals.',
    effects: [{ kind: 'oil-all', amount: -1 }, { kind: 'escalation', amount: 1 }],
  },
  {
    id: 'prov-broadcast-jam',
    title: 'Broadcast Jam',
    body: 'A pirate signal drowns the diplomatic channel for six hours. No one in the room knows what is being said in their name.',
    effects: [{ kind: 'unrest-all', amount: 1 }],
  },
  {
    id: 'prov-mercenary-column',
    title: 'Mercenary Column',
    body: 'The convoy splits. One half drives east. The other half waits.',
    effects: [{ kind: 'casualty-all', amount: 1 }, { kind: 'escalation', amount: 1 }],
  },
  {
    id: 'prov-counterfeit-orders',
    title: 'Counterfeit Orders',
    body: 'Forged signals reach a forward unit. They move before anyone can stop them.',
    effects: [{ kind: 'casualty-target', target: 'highest-military', amount: 2 }],
  },
  {
    id: 'prov-blackout',
    title: 'Capital Blackout',
    body: 'Lights go out across a single city. The grid is fine. The fault is somewhere else.',
    effects: [{ kind: 'capital-all', amount: -1 }],
  },
  {
    id: 'prov-leaked-cable',
    title: 'Leaked Cable',
    body: 'A wire from the negotiation room appears on a foreign front page, edited.',
    effects: [{ kind: 'unrest-all', amount: 1 }, { kind: 'escalation', amount: 1 }],
  },
  {
    id: 'prov-the-quiet-night',
    title: 'A Quiet Night',
    body: 'The convoy stops. No one knows why. The room takes a breath it does not trust.',
    effects: [{ kind: 'narrative', text: 'Even the Convoy hesitates. The room hesitates back.' }],
  },
]
