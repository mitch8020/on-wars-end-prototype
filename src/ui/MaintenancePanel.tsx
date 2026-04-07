import { getCountry } from '../game/lookups'
import { canPerform } from '../game/validators'
import { RESOURCES } from '../game/types'
import type { Action, CountryId } from '../game/types'
import { gameStore, useGameState } from '../store/gameStore'

export function MaintenancePanel() {
  const s = useGameState()
  if (s.phase !== 'maintenance') return null

  return (
    <div className="dossier p-5">
      <div className="classification mb-4">Phase B - Country Maintenance (Simultaneous)</div>
      <div className="grid gap-4 sm:grid-cols-2">
        {s.countryIds.map((countryId) => (
          <CountryMaintenance key={countryId} cid={countryId} />
        ))}
      </div>
      <div className="mt-4 text-xs italic text-[var(--ink-soft)]">
        Each country may take up to 2 Maintenance actions. Then declare done.
      </div>
    </div>
  )
}

function CountryMaintenance({ cid }: { cid: CountryId }) {
  const s = useGameState()
  const country = getCountry(s, cid)

  const dispatch = (action: Action) => gameStore.dispatch(action)

  return (
    <div className={`dossier p-3 ${country.maintenanceDone ? 'opacity-60' : ''}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="h-display text-xl">{country.name}</div>
        <div className="kicker">
          {country.maintenanceActionsTaken}/2 actions{country.maintenanceDone ? ' · DONE' : ''}
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        <Btn
          label="Mobilize"
          can={canPerform(s, { type: 'M_MOBILIZE', from: cid })}
          onClick={() => dispatch({ type: 'M_MOBILIZE', from: cid })}
        />
        <details>
          <summary className="btn tiny" style={{ display: 'inline-block' }}>
            Invest...
          </summary>
          <div className="flex gap-1 mt-1">
            {RESOURCES.map((resource) => (
              <button
                key={resource}
                className="btn tiny"
                disabled={canPerform(s, { type: 'M_INVEST', from: cid, resource }) !== true}
                onClick={() => dispatch({ type: 'M_INVEST', from: cid, resource })}
              >
                +{resource}
              </button>
            ))}
          </div>
        </details>
        <Btn
          label="Aid Self"
          can={canPerform(s, { type: 'M_AID', from: cid, target: 'self' })}
          onClick={() => dispatch({ type: 'M_AID', from: cid, target: 'self' })}
        />
        <Btn
          label="Aid Corridor"
          can={canPerform(s, { type: 'M_AID', from: cid, target: 'corridor' })}
          onClick={() => dispatch({ type: 'M_AID', from: cid, target: 'corridor' })}
          variant="gold"
        />
        <Btn
          label="Intel"
          can={canPerform(s, { type: 'M_INTELLIGENCE', from: cid })}
          onClick={() => dispatch({ type: 'M_INTELLIGENCE', from: cid })}
        />
        <Btn
          label="Stand Down"
          can={canPerform(s, { type: 'M_STAND_DOWN', from: cid })}
          onClick={() => dispatch({ type: 'M_STAND_DOWN', from: cid })}
        />
      </div>
      <div className="mt-2 flex justify-end">
        <button
          className="btn tiny primary"
          disabled={country.maintenanceDone}
          onClick={() => dispatch({ type: 'M_DECLARE_DONE', from: cid })}
        >
          Declare Done
        </button>
      </div>
    </div>
  )
}

function Btn({
  label,
  can,
  onClick,
  variant,
}: {
  label: string
  can: true | { reason: string }
  onClick: () => void
  variant?: 'gold'
}) {
  const disabled = can !== true

  return (
    <button
      className={`btn tiny ${variant ?? ''}`}
      disabled={disabled}
      title={can === true ? '' : can.reason}
      onClick={onClick}
    >
      {label}
    </button>
  )
}
