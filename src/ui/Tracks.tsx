import { getMilitaryLossRequirement } from '../game/conditions'
import { RESOURCE_LABELS } from '../game/scenarios/scenario-0'
import { useGameState } from '../store/gameStore'

export function GameStatusBar() {
  const state = useGameState()
  const disaster = state.currentDisaster

  return (
    <section className="status-bar">
      <StatusItem label="Round" value={`${state.round} / ${state.maxRounds}`} />
      <StatusItem label="Phase" value={state.phase === 'ended' ? 'Ended' : state.phase} />
      <StatusItem label="First Player" value={state.countries[state.firstPlayer].name} />
      <StatusItem label="Active" value={state.phase === 'ended' ? '-' : state.countries[state.activeCountry].name} />
      <StatusItem label="Refugee Pool" value={state.refugeePool} danger={state.refugeePool > 8} />
      <StatusItem label="Global Unrest" value={`${state.globalUnrest} / 7`} danger={state.globalUnrest >= 5} />
      <StatusItem label="Military Loss" value={getMilitaryLossRequirement(state)} />
      <StatusItem
        label="Global Disaster"
        value={disaster ? `${disaster.title}: ${disaster.resource ? `${disaster.requirement} ${RESOURCE_LABELS[disaster.resource]}` : '8 Population'}` : '-'}
        wide
      />
    </section>
  )
}

function StatusItem({
  label,
  value,
  danger = false,
  wide = false,
}: {
  label: string
  value: string | number
  danger?: boolean
  wide?: boolean
}) {
  return (
    <div className={`status-item ${danger ? 'danger' : ''} ${wide ? 'wide' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
