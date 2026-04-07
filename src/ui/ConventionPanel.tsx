import { useState } from 'react'
import { getCountry } from '../game/lookups'
import { canPerform } from '../game/validators'
import { gameStore, useGameState } from '../store/gameStore'
import { MotionDialog } from './MotionDialog'
import { OfferDialog } from './OfferDialog'
import { TreatyDialog } from './TreatyDialog'

export function ConventionPanel() {
  const s = useGameState()
  const [showOffer, setShowOffer] = useState(false)
  const [showCounter, setShowCounter] = useState(false)
  const [showTreaty, setShowTreaty] = useState(false)
  const [showMotion, setShowMotion] = useState(false)

  if (s.phase !== 'convention') {
    return (
      <div className="dossier p-5">
        <div className="classification mb-3">Convention Adjourned</div>
        <p className="text-sm typewriter">
          The room is empty. Maintenance is in progress on each country board. The Convention will
          reconvene next round.
        </p>
      </div>
    )
  }

  const active = s.activeDelegate
  const activeCountry = getCountry(s, active)
  const offer = s.pendingOffer
  const motion = s.pendingMotion

  return (
    <div className="dossier p-5">
      <div className="classification mb-4">
        Convention In Session - Round {s.round} of {s.maxRounds}
      </div>

      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="kicker">At The Microphone</div>
          <div className="h-display text-3xl">{activeCountry.name}</div>
        </div>
        <div className="text-right">
          <div className="kicker">Session Track</div>
          <div className="h-display text-4xl tabular-nums">
            {s.sessionTrack}
            <span className="text-[var(--ink-soft)]">/{s.sessionMax}</span>
          </div>
        </div>
      </div>

      {offer && (
        <div className="dossier p-3 mb-4 border-l-4 border-[var(--alarm)]">
          <div className="kicker mb-1">Offer On The Table</div>
          <div className="text-sm">
            <strong>{offer.proposer}</strong> -&gt; {offer.named.join(', ')}{' '}
            {offer.counterChain > 0 && <span className="stamp">Counter {offer.counterChain}/3</span>}
          </div>
          <ul className="text-xs typewriter mt-1 mb-2">
            {offer.terms.transfers.map((transfer, index) => (
              <li key={index}>
                {transfer.from} -&gt; {transfer.to}: {transfer.amount} {transfer.resource} (
                {transfer.dueRound === 'immediate' ? 'now' : `r${transfer.dueRound}`})
              </li>
            ))}
            {offer.terms.note && <li className="italic">"{offer.terms.note}"</li>}
          </ul>
          <div className="flex flex-wrap gap-2">
            {offer.named.map((countryId) => {
              const status = offer.responses[countryId]
              if (status === undefined) return null
              if (status !== 'pending') {
                return (
                  <span key={countryId} className="stamp">
                    {countryId}: {status}
                  </span>
                )
              }
              return (
                <div key={countryId} className="flex gap-1">
                  <button
                    className="btn tiny gold"
                    onClick={() =>
                      gameStore.dispatch({ type: 'RESPOND_OFFER', from: countryId, response: 'accept' })
                    }
                  >
                    {countryId} accept
                  </button>
                  <button
                    className="btn tiny"
                    onClick={() =>
                      gameStore.dispatch({ type: 'RESPOND_OFFER', from: countryId, response: 'decline' })
                    }
                  >
                    decline
                  </button>
                  <button className="btn tiny alarm" onClick={() => setShowCounter(true)}>
                    counter
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {motion && (
        <div className="dossier p-3 mb-4 border-l-4 border-[var(--gold)]">
          <div className="kicker mb-1">Motion On The Floor</div>
          <div className="text-sm typewriter italic mb-2">{motion.description}</div>
          <div className="flex flex-wrap gap-2">
            {s.countryIds
              .filter((countryId) => motion.votes[countryId] !== undefined)
              .map((countryId) => {
                const vote = motion.votes[countryId]
                if (vote !== 'pending') {
                  return (
                    <span key={countryId} className="stamp">
                      {countryId}: {vote}
                    </span>
                  )
                }

                return (
                  <div key={countryId} className="flex gap-1">
                    <button
                      className="btn tiny gold"
                      onClick={() =>
                        gameStore.dispatch({ type: 'VOTE_MOTION', from: countryId, vote: 'aye' })
                      }
                    >
                      {countryId} AYE
                    </button>
                    <button
                      className="btn tiny alarm"
                      onClick={() =>
                        gameStore.dispatch({ type: 'VOTE_MOTION', from: countryId, vote: 'nay' })
                      }
                    >
                      NAY
                    </button>
                  </div>
                )
              })}
          </div>
        </div>
      )}

      <div className="kicker mb-2">Convention Actions ({activeCountry.name})</div>
      <div className="flex flex-wrap gap-2">
        <ActionBtn
          label="Table Offer"
          can={canPerform(s, {
            type: 'TABLE_OFFER',
            proposer: active,
            named: s.countryIds.filter((countryId) => countryId !== active),
            terms: { transfers: [], note: '' },
            duration: 'immediate',
          })}
          onClick={() => setShowOffer(true)}
        />
        <ActionBtn
          label="Propose Treaty (1 Seal)"
          variant="gold"
          can={canPerform(s, {
            type: 'PROPOSE_TREATY',
            proposer: active,
            signers: [active, ...s.countryIds.filter((countryId) => countryId !== active)],
            terms: [],
            note: '',
          })}
          onClick={() => setShowTreaty(true)}
        />
        <ActionBtn
          label="Call Motion"
          can={canPerform(s, {
            type: 'CALL_MOTION',
            proposer: active,
            kind: 'open-refugee-corridor',
            description: '',
          })}
          onClick={() => setShowMotion(true)}
        />
        <ActionBtn
          label="Yield"
          can={canPerform(s, { type: 'YIELD', from: active })}
          onClick={() => gameStore.dispatch({ type: 'YIELD', from: active })}
        />
        <ActionBtn
          label="Walk Out"
          variant="alarm"
          can={canPerform(s, { type: 'WALK_OUT', from: active })}
          onClick={() => gameStore.dispatch({ type: 'WALK_OUT', from: active })}
        />
        <ActionBtn
          label="Adjourn"
          can={canPerform(s, { type: 'ADJOURN_CONVENTION' })}
          onClick={() => gameStore.dispatch({ type: 'ADJOURN_CONVENTION' })}
        />
      </div>

      {showOffer && <OfferDialog proposer={active} mode="offer" onClose={() => setShowOffer(false)} />}
      {showCounter && offer && (
        <OfferDialog
          proposer={offer.named[0] ?? active}
          mode="counter"
          onClose={() => setShowCounter(false)}
        />
      )}
      {showTreaty && <TreatyDialog proposer={active} onClose={() => setShowTreaty(false)} />}
      {showMotion && <MotionDialog proposer={active} onClose={() => setShowMotion(false)} />}
    </div>
  )
}

function ActionBtn({
  label,
  can,
  onClick,
  variant,
}: {
  label: string
  can: true | { reason: string }
  onClick: () => void
  variant?: 'gold' | 'alarm'
}) {
  const disabled = can !== true

  return (
    <button
      className={`btn ${variant ?? ''}`}
      disabled={disabled}
      title={can === true ? '' : can.reason}
      onClick={onClick}
    >
      {label}
    </button>
  )
}
