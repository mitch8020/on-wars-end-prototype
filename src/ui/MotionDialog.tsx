import { useState } from 'react'
import { gameStore, useGameState } from '../store/gameStore'
import type { CountryId, MotionKind } from '../game/types'

export function MotionDialog({ proposer, onClose }: { proposer: CountryId; onClose: () => void }) {
  const s = useGameState()
  const [kind, setKind] = useState<MotionKind>('open-refugee-corridor')
  const [desc, setDesc] = useState('Open the Refugee Corridor.')

  function submit() {
    gameStore.dispatch({ type: 'CALL_MOTION', proposer, kind, description: desc })
    onClose()
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div className="dossier max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
        <div className="classification mb-3">Motion — Requires Unanimous Consent</div>
        <label className="block mb-3">
          <div className="kicker mb-1">Kind</div>
          <select
            className="w-full"
            value={kind}
            onChange={(e) => {
              const k = e.target.value as MotionKind
              setKind(k)
              if (k === 'open-refugee-corridor') setDesc('Open the Refugee Corridor.')
              else if (k === 'call-the-vote') setDesc('Call the Vote — end the game next round.')
              else if (k === 'recognize-border') setDesc('Recognize the current border.')
              else setDesc('')
            }}
          >
            <option value="open-refugee-corridor">Open Refugee Corridor</option>
            <option value="call-the-vote">Call the Vote</option>
            <option value="recognize-border">Recognize Border</option>
            <option value="custom">Custom…</option>
          </select>
        </label>
        <label className="block mb-3">
          <div className="kicker mb-1">Description</div>
          <textarea className="w-full" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </label>
        <div className="text-xs italic mb-3">
          A failed Motion advances Escalation by 1. From {s.countries[proposer]!.name}.
        </div>
        <div className="flex justify-end gap-2">
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={submit}>
            Call Motion
          </button>
        </div>
      </div>
    </div>
  )
}
