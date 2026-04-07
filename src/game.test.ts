import { describe, expect, it } from 'vitest'
import { reduce, setupGame } from './game'
import { getCountry } from './game/lookups'

describe('On War\'s End — game core', () => {
  it('sets up Scenario 0 deterministically', () => {
    const a = setupGame('cold-border', 1)
    const b = setupGame('cold-border', 1)
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
    expect(a.countryIds).toEqual(['aravell', 'tomerin'])
    expect(a.round).toBe(1)
    expect(a.maxRounds).toBe(6)
    expect(a.escalation).toBe(2)
    expect(a.winterClock).toBe(10)
    expect(a.sessionTrack).toBe(4)
    expect(getCountry(a, 'aravell').resources.oil).toBe(1)
    expect(getCountry(a, 'tomerin').resources.wheat).toBe(1)
    expect(getCountry(a, 'aravell').treatyTokens).toBe(3)
  })

  it('seeds the [CONVOY] crisis card at deck position 4', () => {
    const s = setupGame('cold-border', 99)
    expect(s.crisisDeck[3]).toBe('crisis-convoy')
  })

  it('runs a Convention turn: table offer, accept, propose treaty', () => {
    let s = setupGame('cold-border', 1)
    s = reduce(s, {
      type: 'TABLE_OFFER',
      proposer: 'aravell',
      named: ['tomerin'],
      terms: {
        transfers: [{ from: 'aravell', to: 'tomerin', resource: 'wheat', amount: 2, dueRound: 'immediate' }],
        note: '2 wheat to Tomerin now',
      },
      duration: 'immediate',
    })
    expect(s.pendingOffer).not.toBeNull()
    expect(s.sessionTrack).toBe(3)
    s = reduce(s, { type: 'RESPOND_OFFER', from: 'tomerin', response: 'accept' })
    expect(s.pendingOffer?.status).toBe('accepted')
    expect(getCountry(s, 'aravell').resources.wheat).toBe(2)
    expect(getCountry(s, 'tomerin').resources.wheat).toBe(3)
    s = reduce(s, {
      type: 'PROPOSE_TREATY',
      proposer: 'tomerin',
      signers: ['aravell', 'tomerin'],
      terms: [
        { kind: 'transfer', from: 'tomerin', to: 'aravell', resource: 'oil', amount: 1, dueRound: 2 },
        { kind: 'note', text: '1 oil from Tomerin to Aravell next round' },
      ],
      note: 'Oil pact',
    })
    expect(s.treaties.length).toBe(1)
    expect(getCountry(s, 'tomerin').treatyTokens).toBe(2)
  })

  it('Counter-Offer chain caps at 3', () => {
    let s = setupGame('cold-border', 1)
    s = reduce(s, {
      type: 'TABLE_OFFER',
      proposer: 'aravell',
      named: ['tomerin'],
      terms: { transfers: [], note: 'test' },
      duration: 'immediate',
    })
    for (let i = 1; i <= 3; i++) {
      s = reduce(s, {
        type: 'COUNTER_OFFER',
        from: i % 2 === 1 ? 'tomerin' : 'aravell',
        terms: { transfers: [], note: `c${i}` },
        duration: 'immediate',
      })
      expect(s.pendingOffer?.counterChain).toBe(i)
    }
    expect(() =>
      reduce(s, {
        type: 'COUNTER_OFFER',
        from: 'tomerin',
        terms: { transfers: [], note: 'c4' },
        duration: 'immediate',
      }),
    ).toThrow()
  })

  it('A failed Motion advances Escalation', () => {
    let s = setupGame('cold-border', 1)
    s = reduce(s, {
      type: 'CALL_MOTION',
      proposer: 'aravell',
      kind: 'open-refugee-corridor',
      description: 'Open the Refugee Corridor',
    })
    s = reduce(s, { type: 'VOTE_MOTION', from: 'aravell', vote: 'aye' })
    const before = s.escalation
    s = reduce(s, { type: 'VOTE_MOTION', from: 'tomerin', vote: 'nay' })
    expect(s.escalation).toBe(before + 1)
    expect(s.refugeeCorridorOpen).toBe(false)
  })

  it('Twist Envelope #0 fires when Escalation reaches 6', () => {
    let s = setupGame('cold-border', 1)
    s = reduce(s, { type: 'DEBUG_SET_ESCALATION', value: 5 })
    s = reduce(s, { type: 'DEBUG_SET_PHASE', phase: 'escalation' })
    s = reduce(s, { type: 'RESOLVE_CRISIS' })
    expect(s.twistEnvelopeOpened).toBe(true)
    expect(s.provocationsOpen).toBe(true)
  })

  it('Aravell oil at 0 trips the red line', () => {
    let s = setupGame('cold-border', 1)
    s = reduce(s, {
      type: 'DEBUG_PATCH_COUNTRY',
      country: 'aravell',
      patch: { resources: { oil: 0 } },
    })
    expect(getCountry(s, 'aravell').redLineCrossed).toBe(true)
  })

  it('Winter clock + escalation meeting ends in defeat', () => {
    let s = setupGame('cold-border', 1)
    s = reduce(s, { type: 'DEBUG_SET_ESCALATION', value: 10 })
    expect(s.ending?.result).toBe('defeat')
    expect(s.ending?.epilogueId).toBe('defeat-winter')
  })

  it('does not mutate earlier snapshots when pending offers or motions change', () => {
    let offerState = setupGame('cold-border', 1)
    offerState = reduce(offerState, {
      type: 'TABLE_OFFER',
      proposer: 'aravell',
      named: ['tomerin'],
      terms: { transfers: [], note: 'Snapshot test' },
      duration: 'immediate',
    })

    const resolvedOfferState = reduce(offerState, {
      type: 'RESPOND_OFFER',
      from: 'tomerin',
      response: 'accept',
    })

    expect(offerState.pendingOffer?.responses.tomerin).toBe('pending')
    expect(resolvedOfferState.pendingOffer?.responses.tomerin).toBe('accept')

    let motionState = setupGame('cold-border', 1)
    motionState = reduce(motionState, {
      type: 'CALL_MOTION',
      proposer: 'aravell',
      kind: 'open-refugee-corridor',
      description: 'Snapshot test motion',
    })

    const votedMotionState = reduce(motionState, {
      type: 'VOTE_MOTION',
      from: 'aravell',
      vote: 'aye',
    })

    expect(motionState.pendingMotion?.votes.aravell).toBe('pending')
    expect(votedMotionState.pendingMotion?.votes.aravell).toBe('aye')
  })
})
