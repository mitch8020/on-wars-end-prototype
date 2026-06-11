import { useEffect, useState } from 'react'
import { useGameState } from '../store/gameStore'

export function DebugPanel() {
  const state = useGameState()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === '`' && event.target instanceof HTMLElement && !['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) {
        setOpen((value) => !value)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  if (!open) return null

  return (
    <aside className="debug-panel">
      <div className="panel-head">
        <div>
          <div className="kicker">Debug</div>
          <h2>Viewer state</h2>
        </div>
        <button className="btn tiny" onClick={() => setOpen(false)}>
          Close
        </button>
      </div>
      <pre>{JSON.stringify(state, null, 2)}</pre>
    </aside>
  )
}
