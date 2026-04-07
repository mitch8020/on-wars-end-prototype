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
          Return Home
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
    const id = window.setInterval(() => void refresh(), 4000)
    return () => window.clearInterval(id)
  }, [])

  async function claim(scenarioId: ScenarioId, seat: CountryId) {
    setBusy(`${scenarioId}:${seat}`)
    setError(null)
    try {
      const view = await api.claimSeat(scenarioId, seat)
      // If after claim the game is in progress, jump to it.
      if (view.status === 'in-progress' || view.yourSeat) {
        await navigate({ to: '/play/$scenarioId', params: { scenarioId } })
        return
      }
      await refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function leave(scenarioId: ScenarioId) {
    setBusy(`${scenarioId}:leave`)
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
    <main className="page-wrap pt-10 pb-20">
      <div className="dossier p-8 mb-6">
        <div className="classification mb-4">Convention Lobby — Open Scenarios</div>
        <h1 className="h-display text-5xl mb-2 leading-[0.95]">Pick a chair.</h1>
        <p className="typewriter text-sm max-w-2xl text-[var(--ink-soft)]">
          Each scenario has a fixed number of delegations. Claim one to take that country&apos;s seat. When every chair is filled, the
          Convention begins automatically.
        </p>
      </div>

      {error && <div className="dossier p-3 mb-4 border-l-4 border-[var(--alarm)] typewriter text-sm">{error}</div>}

      {!rooms && <div className="kicker">Loading scenarios…</div>}

      <div className="space-y-4">
        {rooms?.map((room) => {
          const isFull = room.full
          const youHold = !!room.yourSeat
          const locked = isFull && !youHold
          return (
            <div key={room.scenarioId} className="dossier p-6 relative">
              <div className="flex items-start justify-between flex-wrap gap-3 mb-3">
                <div>
                  <div className="kicker mb-1">{room.status === 'in-progress' ? 'In Session' : room.status === 'ended' ? 'Concluded' : 'Lobby'}</div>
                  <h2 className="h-display text-3xl">{room.scenarioName}</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {room.status === 'in-progress' && <span className="stamp">Session In Progress</span>}
                  {room.status === 'ended' && <span className="stamp">Archived</span>}
                  {locked && <span className="stamp">Full — Locked</span>}
                  {youHold && (
                    <Link
                      to="/play/$scenarioId"
                      params={{ scenarioId: room.scenarioId }}
                      className="btn primary tiny"
                    >
                      → Enter The Room
                    </Link>
                  )}
                </div>
              </div>

              <p className="typewriter text-xs text-[var(--ink-soft)] max-w-3xl whitespace-pre-line line-clamp-3 mb-4">
                {room.briefing.split('\n')[0]}
              </p>

              <div className="grid sm:grid-cols-2 gap-2">
                {room.seats.map((seat) => {
                  const taken = !!seat.playerId
                  const yours = seat.isYou
                  const disabled = (taken && !yours) || (locked && !yours) || busy === `${room.scenarioId}:${seat.countryId}`
                  return (
                    <div
                      key={seat.countryId}
                      className={`dossier p-3 flex items-center justify-between ${yours ? 'border-l-4 border-[var(--gold)]' : ''}`}
                    >
                      <div>
                        <div className="kicker">{seat.countryName}</div>
                        <div className="text-sm typewriter">
                          {taken ? (yours ? `${seat.playerName} (you)` : seat.playerName) : <em>Empty seat</em>}
                        </div>
                      </div>
                      {yours ? (
                        <button
                          className="btn alarm tiny"
                          onClick={() => leave(room.scenarioId)}
                          disabled={busy === `${room.scenarioId}:leave`}
                        >
                          Release seat
                        </button>
                      ) : (
                        <button
                          className="btn primary tiny"
                          disabled={disabled}
                          onClick={() => claim(room.scenarioId, seat.countryId)}
                          title={disabled && taken ? 'Taken' : disabled && locked ? 'Game full' : ''}
                        >
                          Claim
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </main>
  )
}
