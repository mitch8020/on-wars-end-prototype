import { useState } from 'react'
import { gameStore, useGameState } from '../store/gameStore'
import type { CountryId, Resource, TreatyTerm } from '../game/types'

const RES: Resource[] = ['wheat', 'oil', 'steel', 'capital']

type Row =
  | { kind: 'transfer'; from: CountryId; to: CountryId; resource: Resource; amount: number; dueRound: number }
  | { kind: 'ceasefire' }

export function TreatyDialog({ proposer, onClose }: { proposer: CountryId; onClose: () => void }) {
  const s = useGameState()
  const others = s.countryIds.filter((id) => id !== proposer)
  const [signers, setSigners] = useState<CountryId[]>([proposer, ...others])
  const [rows, setRows] = useState<Row[]>([])
  const [note, setNote] = useState('')

  function addTransfer() {
    setRows((r) => [
      ...r,
      { kind: 'transfer', from: proposer, to: others[0]!, resource: 'wheat', amount: 1, dueRound: s.round },
    ])
  }
  function addCeasefire() {
    setRows((r) => [...r, { kind: 'ceasefire' }])
  }
  function update(i: number, patch: Partial<Row>) {
    setRows((r) => r.map((row, j) => (i === j ? ({ ...row, ...patch } as Row) : row)))
  }
  function remove(i: number) {
    setRows((r) => r.filter((_, j) => j !== i))
  }

  function submit() {
    const terms: TreatyTerm[] = rows.map((r) => {
      if (r.kind === 'ceasefire') return { kind: 'ceasefire', parties: signers }
      return { kind: 'transfer', from: r.from, to: r.to, resource: r.resource, amount: r.amount, dueRound: r.dueRound }
    })
    if (note.trim()) terms.push({ kind: 'note', text: note })
    gameStore.dispatch({ type: 'PROPOSE_TREATY', proposer, signers, terms, note })
    onClose()
  }

  return (
    <div className="scrim" onClick={onClose}>
      <div className="treaty-card max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="kicker">Convention Of The Cold Border</div>
            <h3 className="h-display text-2xl">Treaty Card</h3>
          </div>
          <span className="seal">SEAL</span>
        </div>

        <div className="text-sm mb-2">
          <strong>SIGNERS:</strong>{' '}
          {s.countryIds.map((c) => (
            <label key={c} className="mr-3">
              <input
                type="checkbox"
                checked={signers.includes(c)}
                onChange={(e) =>
                  setSigners((prev) => (e.target.checked ? [...prev, c] : prev.filter((x) => x !== c)))
                }
              />{' '}
              {s.countries[c]!.name}
            </label>
          ))}
        </div>

        <div className="space-y-2 mb-3">
          {rows.map((row, i) => (
            <div key={i} className="border border-[var(--line)] p-2 text-sm flex flex-wrap gap-2 items-center">
              {row.kind === 'transfer' ? (
                <>
                  <span className="kicker">Transfer</span>
                  <select value={row.from} onChange={(e) => update(i, { from: e.target.value as CountryId })}>
                    {s.countryIds.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  →
                  <select value={row.to} onChange={(e) => update(i, { to: e.target.value as CountryId })}>
                    {s.countryIds.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    className="w-14"
                    value={row.amount}
                    onChange={(e) => update(i, { amount: parseInt(e.target.value) || 1 })}
                  />
                  <select value={row.resource} onChange={(e) => update(i, { resource: e.target.value as Resource })}>
                    {RES.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                  due round
                  <input
                    type="number"
                    min={1}
                    max={6}
                    className="w-14"
                    value={row.dueRound}
                    onChange={(e) => update(i, { dueRound: parseInt(e.target.value) || s.round })}
                  />
                </>
              ) : (
                <>
                  <span className="stamp gold">CEASEFIRE</span>
                  <span className="italic">cessation of hostilities; mutual border recognition; return of prisoners</span>
                </>
              )}
              <button className="btn tiny ml-auto" onClick={() => remove(i)}>
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mb-3">
          <button className="btn tiny" onClick={addTransfer}>
            + Transfer
          </button>
          <button className="btn tiny gold" onClick={addCeasefire}>
            + Ceasefire Clause
          </button>
        </div>

        <textarea
          className="w-full"
          rows={3}
          placeholder="Hand-written note on the card…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <div className="text-xs mt-3 italic text-[var(--ink-soft)]">
          One Treaty token will be paid by {s.countries[proposer]!.name}. Treaty becomes binding on signature.
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn gold primary"
            onClick={submit}
            disabled={signers.length < 2 || rows.length === 0 || s.countries[proposer]!.treatyTokens === 0}
          >
            Sign &amp; Pay 1 Seal
          </button>
        </div>
      </div>
    </div>
  )
}
