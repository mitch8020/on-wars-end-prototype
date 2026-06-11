import { useState } from 'react'
import { RESOURCE_LABELS } from '../game/scenarios/scenario-0'
import { RESOURCES, emptyResourceBag } from '../game/types'
import type { Resource, ResourceBag } from '../game/types'
import { gameStore, useGameSlice } from '../store/gameStore'
import { ResourceBagInputs } from './MaintenancePanel'

export function NegotiationPanel() {
  const { state } = useGameSlice()
  const viewer = state.viewerCountry
  const active = state.activeCountry
  const [needResource, setNeedResource] = useState<Resource>('capital')
  const [resources, setResources] = useState<ResourceBag>(emptyResourceBag())
  const [error, setError] = useState<string | null>(null)
  const canAct = viewer === active && state.phase === 'negotiation'

  async function declareNeed() {
    if (!viewer) return
    await submit({ type: 'DECLARE_NEED', country: viewer, resource: needResource })
  }

  async function revealToken() {
    if (!viewer) return
    await submit({ type: 'REVEAL_TREATY_TOKEN', country: viewer })
  }

  async function offer() {
    if (!viewer) return
    await submit({ type: 'OFFER_RESOURCES', country: viewer, resources })
    setResources(emptyResourceBag())
  }

  async function claim() {
    if (!viewer) return
    await submit({ type: 'CLAIM_RESOURCES', country: viewer, resources })
    setResources(emptyResourceBag())
  }

  async function submit(action: Parameters<typeof gameStore.dispatch>[0]) {
    setError(null)
    try {
      await gameStore.dispatch(action)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <div className="kicker">Negotiation Phase</div>
          <h2>{stepTitle(state.negotiationStep)}</h2>
        </div>
        <span className="stamp">{state.countries[active].name}</span>
      </div>

      <NegotiationSummary />

      {!canAct && <p className="notice">Waiting for {state.countries[active].name}.</p>}

      {canAct && state.negotiationStep === 'need' && (
        <div className="form-grid">
          <label>
            Resource needed
            <select value={needResource} onChange={(event) => setNeedResource(event.target.value as Resource)}>
              {RESOURCES.map((resource) => (
                <option key={resource} value={resource}>
                  {RESOURCE_LABELS[resource]}
                </option>
              ))}
            </select>
          </label>
          <div className="button-row">
            <button className="btn" onClick={declareNeed}>
              Declare need
            </button>
            <button className="btn primary" onClick={revealToken} disabled={!state.countries[viewer].canRevealTreatyToken}>
              Reveal Treaty Token
            </button>
          </div>
        </div>
      )}

      {canAct && state.negotiationStep === 'offer' && (
        <div className="form-grid">
          <ResourceBagInputs label="Offer to collective pool" value={resources} onChange={setResources} />
          <button className="btn primary" onClick={offer}>
            Offer resources
          </button>
        </div>
      )}

      {canAct && state.negotiationStep === 'claim' && (
        <div className="form-grid">
          <ResourceBagInputs label="Claim from collective pool" value={resources} onChange={setResources} />
          <button className="btn primary" onClick={claim}>
            Claim resources
          </button>
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </section>
  )
}

function stepTitle(step: string | null) {
  if (step === 'need') return 'Need Step'
  if (step === 'offer') return 'Offer Step'
  if (step === 'claim') return 'Claim Step'
  return 'Negotiation'
}

function NegotiationSummary() {
  const state = useGameSlice().state
  return (
    <div className="negotiation-summary">
      <div>
        <div className="kicker">Needs</div>
        {state.countryOrder.map((countryId) => {
          const need = state.negotiationNeeds[countryId]
          return (
            <p key={countryId}>
              <strong>{state.countries[countryId].name}:</strong>{' '}
              {need?.kind === 'resource' ? RESOURCE_LABELS[need.resource] : need?.kind === 'treaty-token' ? 'Treaty Token revealed' : '-'}
            </p>
          )
        })}
      </div>
      <div>
        <div className="kicker">Collective Pool</div>
        <p>{RESOURCES.map((resource) => `${RESOURCE_LABELS[resource]} ${state.collectivePool[resource]}`).join(' / ')}</p>
      </div>
    </div>
  )
}
