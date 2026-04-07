import { useState } from 'react'
import { getCountry } from '../game/lookups'
import { RESOURCES, isCountryId, isResource } from '../game/types'
import type { CountryId, TreatyTerm } from '../game/types'
import { gameStore, useGameState } from '../store/gameStore'

type TransferRow = {
  kind: 'transfer'
  from: CountryId
  to: CountryId
  resource: (typeof RESOURCES)[number]
  amount: number
  dueRound: number
}

type Row = TransferRow | { kind: 'ceasefire' }

export function TreatyDialog({ proposer, onClose }: { proposer: CountryId; onClose: () => void }) {
  const s = useGameState()
  const others = s.countryIds.filter((countryId) => countryId !== proposer)
  const [signers, setSigners] = useState<CountryId[]>([proposer, ...others])
  const [rows, setRows] = useState<Row[]>([])
  const [note, setNote] = useState('')
  const proposerCountry = getCountry(s, proposer)

  function addTransfer() {
    setRows((currentRows) => [
      ...currentRows,
      {
        kind: 'transfer',
        from: proposer,
        to: others[0] ?? proposer,
        resource: 'wheat',
        amount: 1,
        dueRound: s.round,
      },
    ])
  }

  function addCeasefire() {
    setRows((currentRows) => [...currentRows, { kind: 'ceasefire' }])
  }

  function updateTransfer(index: number, patch: Partial<TransferRow>) {
    setRows((currentRows) =>
      currentRows.map((row, rowIndex) => {
        if (rowIndex !== index || row.kind !== 'transfer') return row
        return { ...row, ...patch }
      }),
    )
  }

  function remove(index: number) {
    setRows((currentRows) => currentRows.filter((_, rowIndex) => rowIndex !== index))
  }

  function submit() {
    const terms: TreatyTerm[] = rows.map((row) => {
      if (row.kind === 'ceasefire') return { kind: 'ceasefire', parties: signers }
      return {
        kind: 'transfer',
        from: row.from,
        to: row.to,
        resource: row.resource,
        amount: row.amount,
        dueRound: row.dueRound,
      }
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
          {s.countryIds.map((countryId) => (
            <label key={countryId} className="mr-3">
              <input
                type="checkbox"
                checked={signers.includes(countryId)}
                onChange={(e) =>
                  setSigners((currentSigners) =>
                    e.target.checked
                      ? [...currentSigners, countryId]
                      : currentSigners.filter((id) => id !== countryId),
                  )
                }
              />{' '}
              {getCountry(s, countryId).name}
            </label>
          ))}
        </div>

        <div className="space-y-2 mb-3">
          {rows.map((row, index) => (
            <div
              key={index}
              className="border border-[var(--line)] p-2 text-sm flex flex-wrap gap-2 items-center"
            >
              {row.kind === 'transfer' ? (
                <>
                  <span className="kicker">Transfer</span>
                  <select
                    value={row.from}
                    onChange={(e) => {
                      const value = e.target.value
                      if (isCountryId(value)) updateTransfer(index, { from: value })
                    }}
                  >
                    {s.countryIds.map((countryId) => (
                      <option key={countryId} value={countryId}>
                        {countryId}
                      </option>
                    ))}
                  </select>
                  {'->'}
                  <select
                    value={row.to}
                    onChange={(e) => {
                      const value = e.target.value
                      if (isCountryId(value)) updateTransfer(index, { to: value })
                    }}
                  >
                    {s.countryIds.map((countryId) => (
                      <option key={countryId} value={countryId}>
                        {countryId}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    className="w-14"
                    value={row.amount}
                    onChange={(e) => updateTransfer(index, { amount: parseInt(e.target.value, 10) || 1 })}
                  />
                  <select
                    value={row.resource}
                    onChange={(e) => {
                      const value = e.target.value
                      if (isResource(value)) updateTransfer(index, { resource: value })
                    }}
                  >
                    {RESOURCES.map((resource) => (
                      <option key={resource} value={resource}>
                        {resource}
                      </option>
                    ))}
                  </select>
                  due round
                  <input
                    type="number"
                    min={1}
                    max={6}
                    className="w-14"
                    value={row.dueRound}
                    onChange={(e) => updateTransfer(index, { dueRound: parseInt(e.target.value, 10) || s.round })}
                  />
                </>
              ) : (
                <>
                  <span className="stamp gold">CEASEFIRE</span>
                  <span className="italic">
                    cessation of hostilities; mutual border recognition; return of prisoners
                  </span>
                </>
              )}
              <button className="btn tiny ml-auto" onClick={() => remove(index)}>
                x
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
          placeholder="Hand-written note on the card..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <div className="text-xs mt-3 italic text-[var(--ink-soft)]">
          One Treaty token will be paid by {proposerCountry.name}. Treaty becomes binding on signature.
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn gold primary"
            onClick={submit}
            disabled={signers.length < 2 || rows.length === 0 || proposerCountry.treatyTokens === 0}
          >
            Sign &amp; Pay 1 Seal
          </button>
        </div>
      </div>
    </div>
  )
}
