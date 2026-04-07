import { useEffect, useState } from 'react'
import { getCountry } from '../game/lookups'
import { PHASES, RESOURCES } from '../game/types'
import type { CountryId, Phase } from '../game/types'
import { gameStore, useGameMeta, useGameState } from '../store/gameStore'

const DEBUG_TABS = ['state', 'log', 'force', 'io'] as const
const DEBUG_PHASES: Phase[] = PHASES.filter((phase) => phase !== 'setup')

function isFormTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.matches('input,textarea,select')
}

export function DebugPanel() {
  const s = useGameState()
  const meta = useGameMeta()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<(typeof DEBUG_TABS)[number]>('state')
  const [loadJson, setLoadJson] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '`' && !isFormTarget(e.target)) {
        setOpen((current) => !current)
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
        <button className="btn tiny ml-2" onClick={() => setOpen(false)}>
          x
        </button>
      </div>

      <div className="flex gap-1 mb-3">
        <button className="btn tiny" disabled={!meta.canUndo} onClick={() => gameStore.undo()}>
          Undo
        </button>
        <button className="btn tiny" disabled={!meta.canRedo} onClick={() => gameStore.redo()}>
          Redo
        </button>
        <span className="kicker self-center" title="Seed control disabled in online mode">
          online · seed locked by room
        </span>
      </div>

      <div className="flex gap-1 mb-3">
        {DEBUG_TABS.map((nextTab) => (
          <button
            key={nextTab}
            className={`btn tiny ${tab === nextTab ? 'primary' : ''}`}
            onClick={() => setTab(nextTab)}
          >
            {nextTab}
          </button>
        ))}
      </div>

      {tab === 'state' && (
        <pre className="text-[10px] leading-tight whitespace-pre-wrap break-all">
          {JSON.stringify(s, null, 2)}
        </pre>
      )}

      {tab === 'log' && (
        <ol className="space-y-1">
          {meta.log.slice(-30).map((entry, index) => (
            <li key={index} className="border border-[var(--line)] p-1 typewriter">
              <strong>{entry.action.type}</strong> {entry.summary}
            </li>
          ))}
        </ol>
      )}

      {tab === 'force' && (
        <div className="space-y-3">
          <div>
            <div className="kicker mb-1">Set Phase</div>
            <div className="flex gap-1 flex-wrap">
              {DEBUG_PHASES.map((phase) => (
                <button
                  key={phase}
                  className="btn tiny"
                  onClick={() => gameStore.dispatch({ type: 'DEBUG_SET_PHASE', phase })}
                >
                  {phase}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="kicker mb-1">Set Escalation</div>
            <div className="flex gap-1 flex-wrap">
              {[0, 2, 5, 6, 8, 10].map((value) => (
                <button
                  key={value}
                  className="btn tiny"
                  onClick={() => gameStore.dispatch({ type: 'DEBUG_SET_ESCALATION', value })}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="kicker mb-1">Patch Country Resources</div>
            {s.countryIds.map((countryId) => (
              <CountryPatcher key={countryId} cid={countryId} />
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
            Snapshot State to Clipboard
          </button>
          <button
            className="btn tiny"
            onClick={() => navigator.clipboard.writeText(gameStore.exportLog())}
          >
            Export Action Log to Clipboard
          </button>
          <textarea
            rows={6}
            className="w-full"
            placeholder="(load disabled in online mode)"
            value={loadJson}
            onChange={(e) => setLoadJson(e.target.value)}
            disabled
          />
          <button className="btn tiny primary" disabled title="Load disabled in online mode">
            Load State
          </button>
        </div>
      )}
    </div>
  )
}

function CountryPatcher({ cid }: { cid: CountryId }) {
  const s = useGameState()
  const country = getCountry(s, cid)

  return (
    <div className="border border-[var(--line)] p-1 mb-1">
      <div className="font-bold">{country.name}</div>
      <div className="flex gap-1 flex-wrap">
        {RESOURCES.map((resource) => (
          <div key={resource} className="flex items-center gap-1">
            <span>{resource}</span>
            <input
              type="number"
              className="w-12"
              value={country.resources[resource]}
              onChange={(e) =>
                gameStore.dispatch({
                  type: 'DEBUG_PATCH_COUNTRY',
                  country: cid,
                  patch: { resources: { [resource]: parseInt(e.target.value, 10) || 0 } },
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
            value={country.unrest}
            onChange={(e) =>
              gameStore.dispatch({
                type: 'DEBUG_PATCH_COUNTRY',
                country: cid,
                patch: { unrest: parseInt(e.target.value, 10) || 0 },
              })
            }
          />
        </div>
      </div>
    </div>
  )
}
