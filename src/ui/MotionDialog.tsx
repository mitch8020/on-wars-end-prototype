import { useState } from 'react'
import { getCountry } from '../game/lookups'
import { MOTION_KINDS, isMotionKind } from '../game/types'
import type { CountryId, MotionKind } from '../game/types'
import { gameStore, useGameState } from '../store/gameStore'

const DEFAULT_DESCRIPTIONS: Record<MotionKind, string> = {
  'open-refugee-corridor': 'Open the Refugee Corridor.',
  'call-the-vote': 'Call the Vote - end the game next round.',
  'recognize-border': 'Recognize the current border.',
  custom: '',
}

export function MotionDialog({ proposer, onClose }: { proposer: CountryId; onClose: () => void }) {
  const s = useGameState()
  const [kind, setKind] = useState<MotionKind>('open-refugee-corridor')
  const [desc, setDesc] = useState(DEFAULT_DESCRIPTIONS['open-refugee-corridor'])
  const proposerCountry = getCountry(s, proposer)

  function submit() {
    gameStore.dispatch({ type: 'CALL_MOTION', proposer, kind, description: desc })
    onClose()
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div className="dossier max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
        <div className="classification mb-3">Motion - Requires Unanimous Consent</div>
        <label className="block mb-3">
          <div className="kicker mb-1">Kind</div>
          <select
            className="w-full"
            value={kind}
            onChange={(e) => {
              const nextKind = e.target.value
              if (!isMotionKind(nextKind)) return
              setKind(nextKind)
              setDesc(DEFAULT_DESCRIPTIONS[nextKind])
            }}
          >
            {MOTION_KINDS.map((motionKind) => (
              <option key={motionKind} value={motionKind}>
                {motionKind === 'open-refugee-corridor' && 'Open Refugee Corridor'}
                {motionKind === 'call-the-vote' && 'Call the Vote'}
                {motionKind === 'recognize-border' && 'Recognize Border'}
                {motionKind === 'custom' && 'Custom...'}
              </option>
            ))}
          </select>
        </label>
        <label className="block mb-3">
          <div className="kicker mb-1">Description</div>
          <textarea className="w-full" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </label>
        <div className="text-xs italic mb-3">
          A failed Motion advances Escalation by 1. From {proposerCountry.name}.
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
