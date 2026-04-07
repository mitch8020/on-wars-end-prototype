import type React from 'react'
import { useGameState } from '../store/gameStore'

export function EscalationTrack() {
  const s = useGameState()
  const cells: React.ReactNode[] = []
  for (let i = 0; i <= 10; i++) {
    const isThreshold = i === 3 || i === 6 || i === 9
    const isEscalation = i === s.escalation
    const isWinter = i === s.winterClock
    let cls = 'cell'
    if (isThreshold) cls += ' threshold'
    if (isEscalation) cls += ' alarm'
    else if (isWinter) cls += ' filled'
    cells.push(
      <div key={i} className={cls} title={isWinter ? 'Winter Clock' : isEscalation ? 'Escalation' : ''}>
        {isWinter && isEscalation ? '✕' : isWinter ? '❄' : isEscalation ? '▲' : i}
      </div>,
    )
  }
  return (
    <div>
      <div className="kicker mb-1">Escalation ▲ {s.escalation} · Winter ❄ {s.winterClock}</div>
      <div className="track">{cells}</div>
    </div>
  )
}

export function SessionTrack() {
  const s = useGameState()
  const cells = []
  for (let i = 0; i < s.sessionMax; i++) {
    cells.push(<div key={i} className={`cell ${i < s.sessionTrack ? '' : 'filled'}`}>{i + 1}</div>)
  }
  return (
    <div>
      <div className="kicker mb-1">Session · {s.sessionTrack}/{s.sessionMax}</div>
      <div className="track">{cells}</div>
    </div>
  )
}

export function HumanitarianTrack() {
  const s = useGameState()
  const cells = []
  for (let i = 0; i < 6; i++) {
    cells.push(<div key={i} className={`cell ${i < s.humanitarianCorridor ? 'gold' : ''}`}>✋</div>)
  }
  return (
    <div>
      <div className="kicker mb-1">
        Refugee Corridor · {s.refugeeCorridorOpen ? 'OPEN' : 'CLOSED'} · {s.humanitarianCorridor}/3 floor
      </div>
      <div className="track">{cells}</div>
    </div>
  )
}
