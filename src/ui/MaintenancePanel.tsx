import { useEffect, useMemo, useState } from 'react'
import { RESOURCE_LABELS } from '../game/scenarios/scenario-0'
import { RESOURCES, emptyResourceBag } from '../game/types'
import type { EventCard, EventChoice, MaintenanceAction, Resource, ResourceBag } from '../game/types'
import { gameStore, useGameSlice } from '../store/gameStore'

const COMMODITIES = ['wheat', 'steel', 'oil'] as const

export function MaintenancePanel() {
  const { state } = useGameSlice()
  const viewer = state.viewerCountry
  const active = state.activeCountry
  const hand = state.hand
  const [selectedCardId, setSelectedCardId] = useState(hand[0]?.id ?? '')
  const [gainResource, setGainResource] = useState<Resource>('capital')
  const [gainBag, setGainBag] = useState<ResourceBag>(emptyResourceBag())
  const [upgradeOne, setUpgradeOne] = useState<Resource>('capital')
  const [upgradeOneAmount, setUpgradeOneAmount] = useState(1)
  const [useSecondUpgrade, setUseSecondUpgrade] = useState(false)
  const [upgradeTwo, setUpgradeTwo] = useState<Resource>('wheat')
  const [upgradeTwoAmount, setUpgradeTwoAmount] = useState(1)
  const [target, setTarget] = useState<'aravell' | 'tomerin'>('tomerin')
  const [payWith, setPayWith] = useState<'civilianPopulation' | 'military'>('civilianPopulation')
  const [condition, setCondition] = useState<'win' | 'lose'>('win')
  const [actionKind, setActionKind] = useState<MaintenanceAction['kind']>('skip')
  const [investResource, setInvestResource] = useState<(typeof COMMODITIES)[number]>('wheat')
  const [tradeFrom, setTradeFrom] = useState<Resource>('capital')
  const [tradeTo, setTradeTo] = useState<Resource>('wheat')
  const [tradeAmount, setTradeAmount] = useState(1)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setSelectedCardId(hand[0]?.id ?? '')
  }, [hand])

  const selectedCard = useMemo(() => hand.find((card) => card.id === selectedCardId), [hand, selectedCardId])
  const canAct = viewer === active && state.phase === 'maintenance'

  async function submit() {
    if (!viewer || !selectedCard) return
    setError(null)
    try {
      await gameStore.dispatch({
        type: 'TAKE_MAINTENANCE_TURN',
        country: viewer,
        eventCardId: selectedCard.id,
        eventChoice: buildEventChoice(selectedCard),
        maintenanceAction: buildMaintenanceAction(),
      })
    } catch (err) {
      setError((err as Error).message)
    }
  }

  function buildEventChoice(card: EventCard): EventChoice {
    const otherCountry = viewer === 'aravell' ? 'tomerin' : 'aravell'
    const eventTarget = target === viewer ? otherCountry : target
    if (card.kind === 'gain-resources') {
      if (card.amount === 1) return { kind: 'gain', resources: { ...emptyResourceBag(), [gainResource]: 1 } }
      return { kind: 'gain', resources: gainBag }
    }
    if (card.kind === 'upgrade') {
      const choices = [{ from: upgradeOne, amount: upgradeOneAmount }]
      if (card.amount === 2 && useSecondUpgrade) choices.push({ from: upgradeTwo, amount: upgradeTwoAmount })
      return { kind: 'upgrade', choices }
    }
    if (card.kind === 'military-and-other-population-to-refugees') return { kind: 'target-country', target: eventTarget }
    if (card.kind === 'reveal-condition') return { kind: 'reveal-condition', target: eventTarget, payWith, condition }
    return { kind: 'none' }
  }

  function buildMaintenanceAction(): MaintenanceAction {
    if (actionKind === 'mobilize') return { kind: 'mobilize' }
    if (actionKind === 'invest') return { kind: 'invest', resource: investResource }
    if (actionKind === 'aid') return { kind: 'aid' }
    if (actionKind === 'trade') return { kind: 'trade', from: tradeFrom, to: tradeTo, amount: tradeAmount }
    return { kind: 'skip' }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <div className="kicker">Maintenance Phase</div>
          <h2>{state.countries[active].name} acts</h2>
        </div>
        <span className="stamp">Turn {state.maintenanceTurnsTaken[active] + 1} / 5</span>
      </div>

      <p className="quiet">
        Play one Event card, then take one Maintenance action. Each country takes five turns before Resolution begins.
      </p>

      {!canAct && <p className="notice">Waiting for {state.countries[active].name}.</p>}

      {canAct && (
        <div className="form-grid">
          <label>
            Event card
            <select value={selectedCardId} onChange={(event) => setSelectedCardId(event.target.value)}>
              {hand.map((card, index) => (
                <option key={`${card.id}:${index}`} value={card.id}>
                  {card.title}
                </option>
              ))}
            </select>
          </label>

          {selectedCard && <EventChoiceFields card={selectedCard} />}

          <label>
            Maintenance action
            <select value={actionKind} onChange={(event) => setActionKind(event.target.value as MaintenanceAction['kind'])}>
              <option value="skip">Skip</option>
              <option value="mobilize">Mobilize</option>
              <option value="invest">Invest</option>
              <option value="aid">Aid</option>
              <option value="trade">Trade</option>
            </select>
          </label>

          {actionKind === 'invest' && (
            <label>
              Invest result
              <select value={investResource} onChange={(event) => setInvestResource(event.target.value as typeof investResource)}>
                {COMMODITIES.map((resource) => (
                  <option key={resource} value={resource}>
                    {RESOURCE_LABELS[resource]}
                  </option>
                ))}
              </select>
            </label>
          )}

          {actionKind === 'trade' && (
            <div className="nested-grid">
              <label>
                From
                <select value={tradeFrom} onChange={(event) => setTradeFrom(event.target.value as Resource)}>
                  {RESOURCES.map((resource) => (
                    <option key={resource} value={resource}>
                      {RESOURCE_LABELS[resource]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                To
                <select value={tradeTo} onChange={(event) => setTradeTo(event.target.value as Resource)}>
                  {RESOURCES.map((resource) => (
                    <option key={resource} value={resource}>
                      {RESOURCE_LABELS[resource]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Amount
                <input type="number" min="1" value={tradeAmount} onChange={(event) => setTradeAmount(Number(event.target.value))} />
              </label>
            </div>
          )}

          <button className="btn primary" onClick={submit} disabled={!selectedCard}>
            Resolve turn
          </button>
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </section>
  )

  function EventChoiceFields({ card }: { card: EventCard }) {
    if (card.kind === 'gain-resources' && card.amount === 1) {
      return (
        <label>
          Gain
          <select value={gainResource} onChange={(event) => setGainResource(event.target.value as Resource)}>
            {RESOURCES.map((resource) => (
              <option key={resource} value={resource}>
                {RESOURCE_LABELS[resource]}
              </option>
            ))}
          </select>
        </label>
      )
    }

    if (card.kind === 'gain-resources' && card.amount === 2) {
      return <ResourceBagInputs label="Gain exactly 2 total resources" value={gainBag} onChange={setGainBag} />
    }

    if (card.kind === 'upgrade') {
      return (
        <div className="nested-grid">
          <label>
            Upgrade from
            <select value={upgradeOne} onChange={(event) => setUpgradeOne(event.target.value as Resource)}>
              {RESOURCES.map((resource) => (
                <option key={resource} value={resource}>
                  {RESOURCE_LABELS[resource]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cubes
            <input
              type="number"
              min="1"
              value={upgradeOneAmount}
              onChange={(event) => setUpgradeOneAmount(Number(event.target.value))}
            />
          </label>
          {card.amount === 2 && (
            <>
              <label className="checkbox-label">
                <input type="checkbox" checked={useSecondUpgrade} onChange={(event) => setUseSecondUpgrade(event.target.checked)} />
                Use second upgrade
              </label>
              {useSecondUpgrade && (
                <>
                  <label>
                    Second upgrade from
                    <select value={upgradeTwo} onChange={(event) => setUpgradeTwo(event.target.value as Resource)}>
                      {RESOURCES.map((resource) => (
                        <option key={resource} value={resource}>
                          {RESOURCE_LABELS[resource]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Cubes
                    <input
                      type="number"
                      min="1"
                      value={upgradeTwoAmount}
                      onChange={(event) => setUpgradeTwoAmount(Number(event.target.value))}
                    />
                  </label>
                </>
              )}
            </>
          )}
        </div>
      )
    }

    if (card.kind === 'military-and-other-population-to-refugees') {
      return <TargetCountrySelect label="Move population from" />
    }

    if (card.kind === 'reveal-condition') {
      return (
        <div className="nested-grid">
          <TargetCountrySelect label="Reveal to" />
          <label>
            Pay with
            <select value={payWith} onChange={(event) => setPayWith(event.target.value as typeof payWith)}>
              <option value="civilianPopulation">Civilian Population</option>
              <option value="military">Military</option>
            </select>
          </label>
          <label>
            Reveal
            <select value={condition} onChange={(event) => setCondition(event.target.value as typeof condition)}>
              <option value="win">Hidden win condition</option>
              <option value="lose">Hidden lose condition</option>
            </select>
          </label>
        </div>
      )
    }

    return <p className="quiet">{card.text}</p>
  }

  function TargetCountrySelect({ label }: { label: string }) {
    const other = viewer === 'aravell' ? 'tomerin' : 'aravell'
    return (
      <label>
        {label}
        <select value={target === viewer ? other : target} onChange={(event) => setTarget(event.target.value as typeof target)}>
          <option value={other}>{state.countries[other].name}</option>
        </select>
      </label>
    )
  }
}

export function ResourceBagInputs({
  label,
  value,
  onChange,
}: {
  label: string
  value: ResourceBag
  onChange: (value: ResourceBag) => void
}) {
  return (
    <fieldset className="resource-inputs">
      <legend>{label}</legend>
      {RESOURCES.map((resource) => (
        <label key={resource}>
          {RESOURCE_LABELS[resource]}
          <input
            type="number"
            min="0"
            value={value[resource]}
            onChange={(event) => onChange({ ...value, [resource]: Number(event.target.value) })}
          />
        </label>
      ))}
    </fieldset>
  )
}
