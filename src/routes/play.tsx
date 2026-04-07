import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useGameState } from '../store/gameStore'
import { CountryBoard } from '../ui/CountryBoard'
import { ConventionPanel } from '../ui/ConventionPanel'
import { MaintenancePanel } from '../ui/MaintenancePanel'
import { EscalationPanel } from '../ui/EscalationPanel'
import { EndingScreen } from '../ui/EndingScreen'
import { EscalationTrack, HumanitarianTrack, SessionTrack } from '../ui/Tracks'
import { DebugPanel } from '../debug/DebugPanel'
import { SCENARIOS } from '../game/scenarios/scenario-0'
import type { CountryId } from '../game/types'

export const Route = createFileRoute('/play')({ component: PlayPage })

function PlayPage() {
  const s = useGameState()
  const scenario = SCENARIOS[s.scenarioId]
  const [viewer, setViewer] = useState<CountryId | null>(s.countryIds[0]!)
  const [briefingOpen, setBriefingOpen] = useState(true)

  return (
    <main className="page-wrap pt-6 pb-20">
      {briefingOpen && (
        <div className="scrim" onClick={() => setBriefingOpen(false)}>
          <div className="dossier max-w-2xl w-full p-8" onClick={(e) => e.stopPropagation()}>
            <div className="classification mb-4">Scenario 0 — Briefing — Read Aloud</div>
            <h1 className="h-display text-4xl mb-3">{scenario.name}</h1>
            <p className="typewriter text-sm whitespace-pre-line leading-relaxed">{scenario.briefing}</p>
            <div className="mt-5 flex justify-between items-center">
              <span className="stamp">2 Players · 6 Rounds · Tutorial</span>
              <button className="btn primary" onClick={() => setBriefingOpen(false)}>
                Sit at the table
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header strip */}
      <div className="dossier p-4 mb-4 flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="kicker">On War&apos;s End — Prototype v0.1</div>
          <h1 className="h-display text-2xl leading-none mt-1">{scenario.name}</h1>
        </div>
        <div className="flex items-end gap-6">
          <SessionTrack />
          <EscalationTrack />
          <HumanitarianTrack />
        </div>
        <div className="flex items-center gap-2">
          <span className="kicker">View as</span>
          <select value={viewer ?? ''} onChange={(e) => setViewer((e.target.value || null) as CountryId | null)}>
            <option value="">— observer —</option>
            {s.countryIds.map((c) => (
              <option key={c} value={c}>
                {s.countries[c]!.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="space-y-4">
          {s.phase === 'convention' && <ConventionPanel />}
          {s.phase === 'maintenance' && <MaintenancePanel />}
          {s.phase === 'escalation' && <EscalationPanel />}
        </div>
        <div className="space-y-4">
          {s.countryIds.map((cid) => (
            <CountryBoard key={cid} countryId={cid} viewerId={viewer} />
          ))}
        </div>
      </div>

      {/* Treaties ledger */}
      <div className="dossier p-4 mt-4">
        <div className="classification mb-3">Treaty Ledger</div>
        {s.treaties.length === 0 ? (
          <p className="text-sm italic text-[var(--ink-soft)]">No treaties signed.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {s.treaties.map((t) => (
              <div key={t.id} className="treaty-card">
                <div className="flex items-center justify-between mb-1">
                  <div className="kicker">Treaty · r{t.signedRound}</div>
                  <span className="seal" style={{ width: 26, height: 26, fontSize: '0.55rem' }}>⌖</span>
                </div>
                <div className="text-xs">
                  <div><strong>SIGNED:</strong> {t.signers.join(', ')}</div>
                  <ul className="mt-1 space-y-0.5">
                    {t.terms.map((term, i) => (
                      <li key={i}>
                        {term.kind === 'transfer' && `${term.from} → ${term.to}: ${term.amount} ${term.resource} (r${term.dueRound})`}
                        {term.kind === 'ceasefire' && `★ CEASEFIRE: ${term.parties.join(' / ')}`}
                        {term.kind === 'note' && `"${term.text}"`}
                        {term.kind === 'corridor-aid-commitment' && `${term.by} aid corridor +${term.amount} (r${term.dueRound})`}
                      </li>
                    ))}
                  </ul>
                  {t.note && <div className="italic mt-1">"{t.note}"</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <EndingScreen />
      <DebugPanel />
    </main>
  )
}
