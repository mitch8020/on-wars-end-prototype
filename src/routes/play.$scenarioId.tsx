import { useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { DebugPanel } from '../debug/DebugPanel'
import { SCENARIOS, isScenarioId } from '../game/scenarios/scenario-0'
import { isCountryId } from '../game/types'
import type { ScenarioId } from '../game/types'
import { gameStore, useGameMeta, useGameState } from '../store/gameStore'
import { CountryBoard } from '../ui/CountryBoard'
import { ConventionPanel } from '../ui/ConventionPanel'
import { EndingScreen } from '../ui/EndingScreen'
import { EscalationPanel } from '../ui/EscalationPanel'
import { IdentityGate } from '../ui/IdentityGate'
import { MaintenancePanel } from '../ui/MaintenancePanel'
import { EscalationTrack, HumanitarianTrack, SessionTrack } from '../ui/Tracks'

export const Route = createFileRoute('/play/$scenarioId')({ component: PlayPage })

function PlayPage() {
  return (
    <IdentityGate>
      <PlayInner />
    </IdentityGate>
  )
}

function PlayInner() {
  const { scenarioId } = Route.useParams()
  const s = useGameState()
  const meta = useGameMeta()
  const [briefingOpen, setBriefingOpen] = useState(true)

  if (!isScenarioId(scenarioId)) {
    return (
      <main className="page-wrap pt-10">
        <div className="dossier p-6">
          <div className="classification mb-3">Unknown Scenario</div>
          <Link to="/lobby" className="btn">
            Back to lobby
          </Link>
        </div>
      </main>
    )
  }

  const sid: ScenarioId = scenarioId
  const scenario = SCENARIOS[sid]

  useEffect(() => {
    void gameStore.bind(sid)
    return () => gameStore.unbind()
  }, [sid])

  if (meta.status === 'loading') {
    return (
      <main className="page-wrap pt-20 text-center">
        <div className="kicker">Connecting to the room...</div>
      </main>
    )
  }

  const room = meta.room
  if (!room) {
    return (
      <main className="page-wrap pt-20">
        <div className="dossier p-6">
          <div className="kicker">Loading...</div>
        </div>
      </main>
    )
  }

  if (!room.yourSeat) {
    return (
      <main className="page-wrap pt-10">
        <div className="dossier p-6">
          <div className="classification mb-4">No Seat Held</div>
          <p className="typewriter text-sm mb-4">
            You do not currently hold a seat in this scenario. Visit the lobby to claim one.
          </p>
          <Link to="/lobby" className="btn primary">
            Go to lobby
          </Link>
        </div>
      </main>
    )
  }

  if (room.status === 'lobby') {
    return (
      <main className="page-wrap pt-10">
        <div className="dossier p-8">
          <div className="classification mb-4">Convention Pending - Waiting For Delegations</div>
          <h1 className="h-display text-4xl mb-2">{room.scenarioName}</h1>
          <p className="typewriter text-sm mb-4 text-[var(--ink-soft)]">
            The room will open the moment every chair is filled. You hold the {room.yourSeat} seat.
          </p>
          <ul className="mb-4 space-y-1 typewriter text-sm">
            {room.seats.map((seat) => (
              <li key={seat.countryId}>
                <strong>{seat.countryName}:</strong>{' '}
                {seat.playerName ? seat.playerName + (seat.isYou ? ' (you)' : '') : <em>empty</em>}
              </li>
            ))}
          </ul>
          <Link to="/lobby" className="btn">
            Back to lobby
          </Link>
        </div>
      </main>
    )
  }

  const viewer = isCountryId(room.yourSeat) ? room.yourSeat : null

  return (
    <main className="page-wrap pt-6 pb-20">
      {briefingOpen && (
        <div className="scrim" onClick={() => setBriefingOpen(false)}>
          <div className="dossier max-w-2xl w-full p-8" onClick={(e) => e.stopPropagation()}>
            <div className="classification mb-4">Scenario Briefing - Read Aloud</div>
            <h1 className="h-display text-4xl mb-3">{scenario.name}</h1>
            <p className="typewriter text-sm whitespace-pre-line leading-relaxed">{scenario.briefing}</p>
            <div className="mt-5 flex justify-between items-center">
              <span className="stamp">You are {viewer}</span>
              <button className="btn primary" onClick={() => setBriefingOpen(false)}>
                Sit at the table
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="dossier p-4 mb-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="kicker">On War&apos;s End - {room.scenarioName}</div>
          <h1 className="h-display text-2xl leading-none mt-1">You are {viewer}</h1>
        </div>
        <div className="flex items-end gap-6">
          <SessionTrack />
          <EscalationTrack />
          <HumanitarianTrack />
        </div>
        <div className="flex items-center gap-2">
          <Link to="/lobby" className="btn tiny">
            Lobby
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="space-y-4">
          {s.phase === 'convention' && <ConventionPanel />}
          {s.phase === 'maintenance' && <MaintenancePanel />}
          {s.phase === 'escalation' && <EscalationPanel />}
        </div>
        <div className="space-y-4">
          {s.countryIds.map((countryId) => (
            <CountryBoard key={countryId} countryId={countryId} viewerId={viewer} />
          ))}
        </div>
      </div>

      <div className="dossier p-4 mt-4">
        <div className="classification mb-3">Treaty Ledger</div>
        {s.treaties.length === 0 ? (
          <p className="text-sm italic text-[var(--ink-soft)]">No treaties signed.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {s.treaties.map((treaty) => (
              <div key={treaty.id} className="treaty-card">
                <div className="flex items-center justify-between mb-1">
                  <div className="kicker">Treaty · r{treaty.signedRound}</div>
                  <span className="seal" style={{ width: 26, height: 26, fontSize: '0.55rem' }}>
                    ⌖
                  </span>
                </div>
                <div className="text-xs">
                  <div>
                    <strong>SIGNED:</strong> {treaty.signers.join(', ')}
                  </div>
                  <ul className="mt-1 space-y-0.5">
                    {treaty.terms.map((term, index) => (
                      <li key={index}>
                        {term.kind === 'transfer' &&
                          `${term.from} -> ${term.to}: ${term.amount} ${term.resource} (r${term.dueRound})`}
                        {term.kind === 'ceasefire' && `* CEASEFIRE: ${term.parties.join(' / ')}`}
                        {term.kind === 'note' && `"${term.text}"`}
                        {term.kind === 'corridor-aid-commitment' &&
                          `${term.by} aid corridor +${term.amount} (r${term.dueRound})`}
                      </li>
                    ))}
                  </ul>
                  {treaty.note && <div className="italic mt-1">"{treaty.note}"</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {meta.error && (
        <div className="dossier p-3 mt-4 border-l-4 border-[var(--alarm)] typewriter text-sm">
          {meta.error}
        </div>
      )}

      <EndingScreen />
      <DebugPanel />
    </main>
  )
}
