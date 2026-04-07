import type { CrisisCard } from '../types'

// 8 tutorial Crisis cards. The [CONVOY] card is seeded at deck position 4 in setup.
export const TUTORIAL_CRISIS: CrisisCard[] = [
  {
    id: 'crisis-fuel-shortfall',
    title: 'Fuel Shortfall',
    body: 'Tankers are turned around at the strait. Reserves bleed.',
    effects: [{ kind: 'oil-all', amount: -1 }],
  },
  {
    id: 'crisis-bread-line',
    title: 'Bread Line at Dawn',
    body: 'A queue forms outside the bakery in the capital. Cameras follow.',
    effects: [{ kind: 'wheat-all', amount: -1 }, { kind: 'unrest-all', amount: 1 }],
  },
  {
    id: 'crisis-strike-in-the-shipyards',
    title: 'Strike in the Shipyards',
    body: 'The yards stop. The war machine slows. The accountants smile thinly.',
    effects: [{ kind: 'unrest-target', target: 'all', amount: 1 }, { kind: 'capital-all', amount: -1 }],
  },
  {
    id: 'crisis-border-skirmish',
    title: 'Border Skirmish',
    body: 'A patrol meets a patrol in the snow. Each side fires first. Again.',
    effects: [{ kind: 'casualty-all', amount: 1 }, { kind: 'escalation', amount: 1 }],
  },
  {
    id: 'crisis-quiet-week',
    title: 'A Quiet Week',
    body: 'For seven days nothing happens that the news will report. The radiator clicks.',
    effects: [{ kind: 'narrative', text: 'A rare lull. The room exhales.' }],
  },
  {
    id: 'crisis-convoy',
    title: '[CONVOY]',
    body: 'The radio operator reports an unidentified convoy moving fast on a road no map shows. No flag. No transponder. Generals demand an answer.',
    effects: [{ kind: 'convoy-warning' }, { kind: 'escalation', amount: 1 }],
  },
  {
    id: 'crisis-hospital-overwhelmed',
    title: 'Hospital Overwhelmed',
    body: 'The border hospital runs out of clean linen. The corridor needs aid that no one has authorized.',
    effects: [{ kind: 'humanitarian-corridor', amount: -1 }, { kind: 'casualty-all', amount: 1 }],
  },
  {
    id: 'crisis-coalition-cracks',
    title: 'Coalition Cracks',
    body: 'A junior partner threatens to walk. The cabinet meets at midnight and adjourns at three.',
    effects: [{ kind: 'unrest-all', amount: 1 }],
  },
]

export const CONVOY_CARD_ID = 'crisis-convoy'
