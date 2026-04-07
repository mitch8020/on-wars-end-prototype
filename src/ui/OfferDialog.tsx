import { useState } from 'react'
import { gameStore, useGameState } from '../store/gameStore'
import type { CountryId, OfferTermInput, Resource } from '../game/types'

const RES: Resource[] = ['wheat', 'oil', 'steel', 'capital']

export function OfferDialog({
  proposer,
  mode,
  onClose,
}: {
  proposer: CountryId
  mode: 'offer' | 'counter'
  onClose: () => void
}) {
  const s = useGameState()
  const others = s.countryIds.filter((id) => id !== proposer)
  const [target, setTarget] = useState<CountryId>(others[0]!)
  const [give, setGive] = useState<Resource>('wheat')
  const [giveAmt, setGiveAmt] = useState(1)
  const [getRes, setGetRes] = useState<Resource>('oil')
  const [getAmt, setGetAmt] = useState(1)
  const [whenOut, setWhenOut] = useState<'immediate' | number>('immediate')
  const [whenIn, setWhenIn] = useState<'immediate' | number>('immediate')
  const [note, setNote] = useState('')

  function submit() {
    const transfers: OfferTermInput['transfers'] = []
    if (giveAmt > 0)
      transfers.push({ from: proposer, to: target, resource: give, amount: giveAmt, dueRound: whenOut })
    if (getAmt > 0)
      transfers.push({ from: target, to: proposer, resource: getRes, amount: getAmt, dueRound: whenIn })
    if (mode === 'offer') {
      gameStore.dispatch({
        type: 'TABLE_OFFER',
        proposer,
        named: [target],
        terms: { transfers, note },
        duration: 'immediate',
      })
    } else {
      gameStore.dispatch({
        type: 'COUNTER_OFFER',
        from: proposer,
        terms: { transfers, note },
        duration: 'immediate',
      })
    }
    onClose()
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div
        className="dossier relative max-w-xl w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="classification mb-4">{mode === 'offer' ? 'Tabled Offer — Convention Floor' : 'Counter-Offer — Counter Chain'}</div>
        <div className="kicker mb-1">From</div>
        <div className="h-display text-2xl mb-3">{s.countries[proposer]!.name}</div>

        {mode === 'offer' && (
          <label className="block mb-3">
            <div className="kicker mb-1">Named Party</div>
            <select value={target} onChange={(e) => setTarget(e.target.value as CountryId)} className="w-full">
              {others.map((c) => (
                <option key={c} value={c}>
                  {s.countries[c]!.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="dossier p-3">
            <div className="kicker mb-2">We Offer</div>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={giveAmt}
                onChange={(e) => setGiveAmt(parseInt(e.target.value) || 0)}
                className="w-16"
              />
              <select value={give} onChange={(e) => setGive(e.target.value as Resource)}>
                {RES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="kicker mt-2 mb-1">Due</div>
            <select value={whenOut} onChange={(e) => setWhenOut(e.target.value === 'immediate' ? 'immediate' : parseInt(e.target.value))}>
              <option value="immediate">immediate</option>
              {[1, 2, 3, 4, 5, 6].map((r) => (
                <option key={r} value={r}>round {r}</option>
              ))}
            </select>
          </div>

          <div className="dossier p-3">
            <div className="kicker mb-2">We Ask</div>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={getAmt}
                onChange={(e) => setGetAmt(parseInt(e.target.value) || 0)}
                className="w-16"
              />
              <select value={getRes} onChange={(e) => setGetRes(e.target.value as Resource)}>
                {RES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="kicker mt-2 mb-1">Due</div>
            <select value={whenIn} onChange={(e) => setWhenIn(e.target.value === 'immediate' ? 'immediate' : parseInt(e.target.value))}>
              <option value="immediate">immediate</option>
              {[1, 2, 3, 4, 5, 6].map((r) => (
                <option key={r} value={r}>round {r}</option>
              ))}
            </select>
          </div>
        </div>

        <label className="block mt-3">
          <div className="kicker mb-1">Note (in fiction)</div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="w-full" />
        </label>

        <div className="mt-4 flex justify-end gap-2">
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={submit}>
            Table {mode === 'offer' ? 'Offer' : 'Counter'}
          </button>
        </div>
      </div>
    </div>
  )
}
