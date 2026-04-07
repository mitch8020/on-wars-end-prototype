import { useEffect, useState } from 'react'
import { gameStore, useGameMeta, useGameState } from '../store/gameStore'
import type { CountryId, Phase } from '../game/types'

export function DebugPanel() {
  const s = useGameState()
  const meta = useGameMeta()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'state' | 'log' | 'force' | 'io'>('state')
  const [loadJson, setLoadJson] = useState('')
  const [seed, setSeed] = useState(s.seed)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '`' && !(e.target as HTMLElement)?.matches?.('input,textarea,select')) {
        setOpen((o) => !o)
        e.preventDefault()
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (e.shiftKey) gameStore.redo()
        else gameStore.undo()
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!open) {
    return (
      <button
        className="btn tiny fixed bottom-4 right-4 z-40"
        onClick={() => setOpen(true)}
        title="Toggle debug (`)"
      >
        ` Debug
      </button>
    )
  }

  return (
    <div className="fixed inset-y-0 right-0 w-[440px] z-40 dossier scanlines overflow-y-auto p-4 text-xs">
      <div className="flex justify-between items-center mb-3">
        <div className="classification flex-1">Operator Console</div>
        <button className="btn tiny ml-2" onClick={() => setOpen(false)}>×</button>
      </div>

      <div className="flex gap-1 mb-3">
        <button className="btn tiny" disabled={!meta.canUndo} onClick={() => gameStore.undo()}>↶ Undo</button>
        <button className="btn tiny" disabled={!meta.canRedo} onClick={() => gameStore.redo()}>↷ Redo</button>
        <input
          type="number"
          className="w-16"
          value={seed}
          onChange={(e) => setSeed(parseInt(e.target.value) || 0)}
        />
        <button
          className="btn tiny alarm"
          onClick={() => gameStore.newGame('cold-border', seed)}
          title="New game with seed"
        >
          New
        </button>
      </div>

      <div className="flex gap-1 mb-3">
        {(['state', 'log', 'force', 'io'] as const).map((t) => (
          <button key={t} className={`btn tiny ${tab === t ? 'primary' : ''}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'state' && (
        <pre className="text-[10px] leading-tight whitespace-pre-wrap break-all">{JSON.stringify(s, null, 2)}</pre>
      )}

      {tab === 'log' && (
        <ol className="space-y-1">
          {meta.log.slice(-30).map((a, i) => (
            <li key={i} className="border border-[var(--line)] p-1 typewriter">
              <strong>{a.type}</strong> {JSON.stringify(a).slice(0, 200)}
            </li>
          ))}
        </ol>
      )}

      {tab === 'force' && (
        <div className="space-y-3">
          <div>
            <div className="kicker mb-1">Set Phase</div>
            <div className="flex gap-1 flex-wrap">
              {(['convention', 'maintenance', 'escalation', 'ended'] as Phase[]).map((p) => (
                <button
                  key={p}
                  className="btn tiny"
                  onClick={() => gameStore.dispatch({ type: 'DEBUG_SET_PHASE', phase: p })}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="kicker mb-1">Set Escalation</div>
            <div className="flex gap-1 flex-wrap">
              {[0, 2, 5, 6, 8, 10].map((n) => (
                <button
                  key={n}
                  className="btn tiny"
                  onClick={() => gameStore.dispatch({ type: 'DEBUG_SET_ESCALATION', value: n })}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="kicker mb-1">Patch Country Resources</div>
            {s.countryIds.map((cid: CountryId) => (
              <CountryPatcher key={cid} cid={cid} />
            ))}
          </div>
          <div>
            <button
              className="btn tiny alarm"
              onClick={() => gameStore.dispatch({ type: 'DEBUG_TRIGGER_TWIST' })}
            >
              Open Twist Envelope
            </button>
          </div>
        </div>
      )}

      {tab === 'io' && (
        <div className="space-y-3">
          <button
            className="btn tiny"
            onClick={() => navigator.clipboard.writeText(gameStore.exportState())}
          >
            Snapshot State → Clipboard
          </button>
          <button
            className="btn tiny"
            onClick={() => navigator.clipboard.writeText(gameStore.exportLog())}
          >
            Export Action Log → Clipboard
          </button>
          <textarea
            rows={6}
            className="w-full"
            placeholder="Paste state JSON…"
            value={loadJson}
            onChange={(e) => setLoadJson(e.target.value)}
          />
          <button
            className="btn tiny primary"
            onClick={() => {
              try {
                gameStore.loadState(JSON.parse(loadJson))
              } catch (e) {
                alert((e as Error).message)
              }
            }}
          >
            Load State
          </button>
        </div>
      )}
    </div>
  )
}

function CountryPatcher({ cid }: { cid: CountryId }) {
  const s = useGameState()
  const c = s.countries[cid]!
  return (
    <div className="border border-[var(--line)] p-1 mb-1">
      <div className="font-bold">{c.name}</div>
      <div className="flex gap-1 flex-wrap">
        {(['wheat', 'oil', 'steel', 'capital'] as const).map((r) => (
          <div key={r} className="flex items-center gap-1">
            <span>{r}</span>
            <input
              type="number"
              className="w-12"
              value={c.resources[r]}
              onChange={(e) =>
                gameStore.dispatch({
                  type: 'DEBUG_PATCH_COUNTRY',
                  country: cid,
                  patch: { resources: { [r]: parseInt(e.target.value) || 0 } },
                })
              }
            />
          </div>
        ))}
        <div className="flex items-center gap-1">
          <span>unrest</span>
          <input
            type="number"
            className="w-12"
            value={c.unrest}
            onChange={(e) =>
              gameStore.dispatch({
                type: 'DEBUG_PATCH_COUNTRY',
                country: cid,
                patch: { unrest: parseInt(e.target.value) || 0 },
              })
            }
          />
        </div>
      </div>
    </div>
  )
}
