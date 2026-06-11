import { Link } from '@tanstack/react-router'
import { useGameState } from '../store/gameStore'

export function EndingScreen() {
  const state = useGameState()
  if (!state.ending) return null

  return (
    <div className="scrim">
      <section className="panel ending-panel">
        <div className="classification">{state.ending.result === 'victory' ? 'Victory' : 'Defeat'}</div>
        <h1>{state.ending.result === 'victory' ? 'The war ended in a room.' : 'The room ran out of country.'}</h1>
        <p className="notice">{state.ending.reason}</p>
        <p className="epilogue">{state.ending.epilogue}</p>
        <Link to="/lobby" className="btn primary">
          Return to lobby
        </Link>
      </section>
    </div>
  )
}
