import { useState } from 'react'
import { getMilitaryLossRequirement } from '../game/conditions'
import { RESOURCE_LABELS } from '../game/scenarios/scenario-0'
import { emptyResourceBag } from '../game/types'
import type { ResolutionPayment } from '../game/types'
import { gameStore, useGameSlice } from '../store/gameStore'
import { ResourceBagInputs } from './MaintenancePanel'

export function ResolutionPanel() {
  const { state } = useGameSlice()
  const viewer = state.viewerCountry
  const active = state.activeCountry
  const disaster = state.currentDisaster
  const [militaryLoss, setMilitaryLoss] = useState(0)
  const [payment, setPayment] = useState<ResolutionPayment>({
    resources: emptyResourceBag(),
    civilianPopulation: 0,
    military: 0,
  })
  const [error, setError] = useState<string | null>(null)
  const canAct = viewer === active && state.phase === 'resolution'

  async function submit() {
    if (!viewer) return
    setError(null)
    try {
      await gameStore.dispatch({
        type: 'SUBMIT_RESOLUTION_CONTRIBUTION',
        country: viewer,
        militaryLoss,
        disaster: payment,
      })
      setMilitaryLoss(0)
      setPayment({ resources: emptyResourceBag(), civilianPopulation: 0, military: 0 })
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <div className="kicker">Resolution Phase</div>
          <h2>{state.countries[active].name} contributes</h2>
        </div>
        <span className="stamp">One window each</span>
      </div>

      <div className="requirement-grid">
        <div>
          <span>Military Loss Requirement</span>
          <strong>{getMilitaryLossRequirement(state)}</strong>
        </div>
        <div>
          <span>Global Disaster</span>
          <strong>{disaster ? disaster.title : '-'}</strong>
          <small>{disaster?.text}</small>
        </div>
      </div>

      {!canAct && <p className="notice">Waiting for {state.countries[active].name} to contribute.</p>}

      {canAct && (
        <div className="form-grid">
          <label>
            Military lost toward requirement
            <input type="number" min="0" value={militaryLoss} onChange={(event) => setMilitaryLoss(Number(event.target.value))} />
          </label>

          {disaster?.kind === 'pandemic' ? (
            <div className="nested-grid">
              <label>
                Civilian Population for Pandemic
                <input
                  type="number"
                  min="0"
                  value={payment.civilianPopulation}
                  onChange={(event) => setPayment({ ...payment, civilianPopulation: Number(event.target.value) })}
                />
              </label>
              <label>
                Military for Pandemic
                <input
                  type="number"
                  min="0"
                  value={payment.military}
                  onChange={(event) => setPayment({ ...payment, military: Number(event.target.value) })}
                />
              </label>
            </div>
          ) : disaster?.resource ? (
            <ResourceBagInputs
              label={`Contribute ${RESOURCE_LABELS[disaster.resource]} to ${disaster.title}`}
              value={payment.resources}
              onChange={(resources) => setPayment({ ...payment, resources })}
            />
          ) : null}

          <button className="btn primary" onClick={submit}>
            Submit contribution
          </button>
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </section>
  )
}
