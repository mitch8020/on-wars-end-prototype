import { useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { DebugPanel } from '../debug/DebugPanel'
import { SCENARIOS } from '../game/scenarios/scenario-0'
import { isCountryId, isScenarioId } from '../game/types'
import type { ScenarioId } from '../game/types'
import { gameStore, useGameSlice } from '../store/gameStore'
import { CountryBoard } from '../ui/CountryBoard'
import { EndingScreen } from '../ui/EndingScreen'
import { IdentityGate } from '../ui/IdentityGate'
import { MaintenancePanel } from '../ui/MaintenancePanel'
import { NegotiationPanel } from '../ui/NegotiationPanel'
import { ResolutionPanel } from '../ui/ResolutionPanel'
import { RulesReference } from '../ui/RulesReference'
import { GameStatusBar } from '../ui/Tracks'

export const Route = createFileRoute('/play/$scenarioId')({ component: PlayPage })

function PlayPage() {
  return (
    <IdentityGate>
      <PlayInner />
    </IdentityGate>
  )
}

function PlayInner() {
  const params = Route.useParams()
  const [briefingOpen, setBriefingOpen] = useState(true)

  if (!isScenarioId(params.scenarioId)) {
    return (
      <main className="page-wrap flow">
        <section className="panel">
          <div className="classification">Unknown Scenario</div>
          <Link to="/lobby" className="btn primary">
            Back to lobby
          </Link>
        </section>
      </main>
    )
  }

  return <BoundPlayPage scenarioId={params.scenarioId} briefingOpen={briefingOpen} setBriefingOpen={setBriefingOpen} />
}

function BoundPlayPage({
  scenarioId,
  briefingOpen,
  setBriefingOpen,
}: {
  scenarioId: ScenarioId
  briefingOpen: boolean
  setBriefingOpen: (open: boolean) => void
}) {
  const { state, room, status, error } = useGameSlice()
  const scenario = SCENARIOS[scenarioId]

  useEffect(() => {
    void gameStore.bind(scenarioId)
    return () => gameStore.unbind()
  }, [scenarioId])

  if (status === 'loading') {
    return (
      <main className="page-wrap flow">
        <p className="notice">Connecting to the room...</p>
      </main>
    )
  }

  if (!room) {
    return (
      <main className="page-wrap flow">
        <section className="panel">
          <p className="notice">Loading room.</p>
        </section>
      </main>
    )
  }

  if (!room.yourSeat || !isCountryId(room.yourSeat)) {
    return (
      <main className="page-wrap flow">
        <section className="panel">
          <div className="classification">No Seat Held</div>
          <p className="quiet">Claim Aravell or Tomerin in the lobby before entering the scenario room.</p>
          <Link to="/lobby" className="btn primary">
            Go to lobby
          </Link>
        </section>
      </main>
    )
  }

  if (room.status === 'lobby') {
    return (
      <main className="page-wrap flow">
        <section className="panel">
          <div className="classification">Waiting For Delegations</div>
          <h1>{room.scenarioName}</h1>
          <p className="quiet">The game starts automatically when both seats are claimed.</p>
          <SeatList />
          <Link to="/lobby" className="btn">
            Back to lobby
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="page-wrap flow play-page">
      {briefingOpen && (
        <div className="scrim">
          <section className="panel briefing-panel">
            <div className="classification">Scenario Briefing - Read Aloud</div>
            <h1>{scenario.name}</h1>
            <p className="epilogue">{scenario.briefing}</p>
            <button className="btn primary" onClick={() => setBriefingOpen(false)}>
              Sit at the table
            </button>
          </section>
        </div>
      )}

      <section className="hero-panel">
        <div>
          <div className="kicker">On War&apos;s End v1.0</div>
          <h1>{scenario.name}</h1>
          <p>You are {state.countries[room.yourSeat].name}. End the war before the table fails a shared requirement.</p>
        </div>
        <Link to="/lobby" className="btn">
          Lobby
        </Link>
      </section>

      <GameStatusBar />

      <div className="play-grid">
        <div className="flow">
          {state.phase === 'maintenance' && <MaintenancePanel />}
          {state.phase === 'resolution' && <ResolutionPanel />}
          {state.phase === 'negotiation' && <NegotiationPanel />}
          <RulesReference />
          <ActionLog />
        </div>
        <aside className="flow">
          {state.countryOrder.map((countryId) => (
            <CountryBoard key={countryId} countryId={countryId} />
          ))}
        </aside>
      </div>

      {error && <p className="error">{error}</p>}
      <EndingScreen />
      <DebugPanel />
    </main>
  )
}

function SeatList() {
  const { room } = useGameSlice()
  if (!room) return null
  return (
    <div className="seat-list">
      {room.seats.map((seat) => (
        <div key={seat.countryId} className="seat-card">
          <strong>{seat.countryName}</strong>
          <span>{seat.playerName ? `${seat.playerName}${seat.isYou ? ' (you)' : ''}` : 'Empty'}</span>
        </div>
      ))}
    </div>
  )
}

function ActionLog() {
  const { state } = useGameSlice()
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <div className="kicker">Table Log</div>
          <h2>Recent actions</h2>
        </div>
      </div>
      <ol className="log-list">
        {state.log.slice(-8).map((entry) => (
          <li key={entry.index}>
            <span>R{entry.round}</span>
            {entry.summary}
          </li>
        ))}
      </ol>
    </section>
  )
}
