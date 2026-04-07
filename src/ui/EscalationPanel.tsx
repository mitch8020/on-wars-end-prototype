import { gameStore, useGameState } from '../store/gameStore'
import { getCard } from '../game/reducer'

export function EscalationPanel() {
  const s = useGameState()
  if (s.phase !== 'escalation') return null
  const lastCrisis = s.crisisDiscard.at(-1)
  const lastProv = s.provocationDiscard.at(-1)

  return (
    <div className="dossier p-5">
      <div className="classification mb-4">Escalation Step — Round {s.round}</div>
      <div className="flex flex-wrap gap-2 mb-4">
        <button className="btn alarm" onClick={() => gameStore.dispatch({ type: 'RESOLVE_CRISIS' })}>
          Draw Crisis
        </button>
        {s.provocationsOpen && (
          <button className="btn alarm" onClick={() => gameStore.dispatch({ type: 'RESOLVE_PROVOCATION' })}>
            Draw Provocation
          </button>
        )}
        <button className="btn primary" onClick={() => gameStore.dispatch({ type: 'ADVANCE_ROUND' })}>
          Advance Round →
        </button>
      </div>

      {lastCrisis && <Card id={lastCrisis} kind="Crisis" />}
      {lastProv && <Card id={lastProv} kind="Provocation" />}

      {s.twistEnvelopeOpened && (
        <div className="mt-4 dossier p-3 border-2 border-[var(--alarm)]">
          <div className="classification mb-2">Twist Envelope #0 — Opened</div>
          <p className="typewriter text-sm">
            The Convoy arrives. The third road on the southern side of the pass — the one your maps don't mark — is full
            of vehicles. From this moment, the Escalation Step also draws a Provocation. Provocations ignore Treaties.
          </p>
        </div>
      )}
    </div>
  )
}

function Card({ id, kind }: { id: string; kind: string }) {
  const c = getCard(id)
  return (
    <div className="treaty-card mt-2">
      <div className="kicker">{kind}</div>
      <div className="h-display text-2xl mb-1">{c.title}</div>
      <p className="text-sm typewriter">{c.body}</p>
    </div>
  )
}
