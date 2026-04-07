import { useGameState } from '../store/gameStore'
import { SCENARIOS } from '../game/scenarios/scenario-0'

export function EndingScreen() {
  const s = useGameState()
  if (!s.ending) return null
  const scenario = SCENARIOS[s.scenarioId]
  const epilogue = scenario.epilogues[s.ending.epilogueId] ?? scenario.epilogues.victory

  const colors = {
    victory: 'gold',
    stalemate: 'alarm',
    defeat: 'alarm',
    partial: '',
  } as const

  return (
    <div className="scrim">
      <div className="dossier max-w-3xl w-full p-8">
        <div className="classification mb-6">End Of Negotiation</div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="kicker">Resolution</div>
            <h1 className="h-display text-5xl uppercase">{s.ending.result}</h1>
          </div>
          <span className={`stamp ${colors[s.ending.result]}`}>{s.ending.epilogueId}</span>
        </div>
        <p className="typewriter text-base whitespace-pre-line leading-relaxed">{epilogue}</p>
        <div className="mt-6 text-xs italic text-[var(--ink-soft)]">{s.ending.reason}</div>
      </div>
    </div>
  )
}
