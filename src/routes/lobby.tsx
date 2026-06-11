import { useEffect, useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { api } from '../api/client'
import type { RoomView } from '../api/client'
import type { CountryId, ScenarioId } from '../game/types'
import { IdentityGate } from '../ui/IdentityGate'

export const Route = createFileRoute('/lobby')({ component: LobbyPage })

function LobbyPage() {
  return (
    <IdentityGate
      secondaryAction={
        <Link to="/" className="btn">
          Home
        </Link>
      }
    >
      <LobbyView />
    </IdentityGate>
  )
}

function LobbyView() {
  const [rooms, setRooms] = useState<RoomView[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const navigate = useNavigate()

  async function refresh() {
    try {
      setRooms(await api.listLobby())
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 4000)
    return () => window.clearInterval(timer)
  }, [])

  async function claim(scenarioId: ScenarioId, seat: CountryId) {
    setBusy(`${scenarioId}:${seat}`)
    setError(null)
    try {
      const room = await api.claimSeat(scenarioId, seat)
      if (room.yourSeat) await navigate({ to: '/play/$scenarioId', params: { scenarioId } })
      else await refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function leave(scenarioId: ScenarioId) {
    setBusy(`${scenarioId}:leave`)
    setError(null)
    try {
      await api.leaveSeat(scenarioId)
      await refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="page-wrap flow">
      <section className="hero-panel">
        <div>
          <div className="kicker">Scenario Lobby</div>
          <h1>Claim a chair.</h1>
          <p>Scenario 0 starts as soon as Aravell and Tomerin are both held by delegates.</p>
        </div>
        <Link to="/" className="btn">
          Home
        </Link>
      </section>

      {error && <p className="error">{error}</p>}
      {!rooms && <p className="notice">Loading scenarios...</p>}

      <div className="flow">
        {rooms?.map((room) => (
          <section key={room.scenarioId} className="panel">
            <div className="panel-head">
              <div>
                <div className="kicker">{room.status}</div>
                <h2>{room.scenarioName}</h2>
              </div>
              {room.yourSeat && (
                <Link to="/play/$scenarioId" params={{ scenarioId: room.scenarioId }} className="btn primary">
                  Enter room
                </Link>
              )}
            </div>
            <p className="quiet">{room.briefing.split('\n')[0]}</p>
            <div className="seat-list">
              {room.seats.map((seat) => {
                const taken = !!seat.playerId
                const busyKey = `${room.scenarioId}:${seat.countryId}`
                return (
                  <div key={seat.countryId} className={`seat-card ${seat.isYou ? 'held' : ''}`}>
                    <div>
                      <strong>{seat.countryName}</strong>
                      <span>{taken ? `${seat.playerName}${seat.isYou ? ' (you)' : ''}` : 'Empty seat'}</span>
                    </div>
                    {seat.isYou ? (
                      <button className="btn tiny" onClick={() => leave(room.scenarioId)} disabled={busy === `${room.scenarioId}:leave`}>
                        Release
                      </button>
                    ) : (
                      <button
                        className="btn primary tiny"
                        onClick={() => claim(room.scenarioId, seat.countryId)}
                        disabled={taken || room.status !== 'lobby' || busy === busyKey}
                      >
                        Claim
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
