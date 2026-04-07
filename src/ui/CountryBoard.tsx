import { useState } from 'react'
import { getCountry } from '../game/lookups'
import { COUNTRIES, SPECIAL_ASSETS, getSpecialAsset } from '../game/scenarios/countries'
import { canPerform } from '../game/validators'
import { RESOURCES } from '../game/types'
import type { CountryId, Resource } from '../game/types'
import { gameStore, useGameState } from '../store/gameStore'

const RES_GLYPH: Record<Resource, string> = { wheat: '◇', oil: '●', steel: '▣', capital: '○' }
const RES_NAME: Record<Resource, string> = {
  wheat: 'Wheat',
  oil: 'Oil',
  steel: 'Steel',
  capital: 'Capital',
}

export function CountryBoard({
  countryId,
  viewerId,
}: {
  countryId: CountryId
  viewerId: CountryId | null
}) {
  const s = useGameState()
  const c = getCountry(s, countryId)
  const isOwner = viewerId === countryId
  const isActive = s.activeDelegate === countryId && s.phase === 'convention'
  const [revealRedLine, setRevealRedLine] = useState(false)
  const specialAsset = getSpecialAsset(countryId)

  return (
    <div
      className={`country-board rise ${isActive ? 'is-active' : ''} ${
        c.walkedOut ? 'walked-out' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="kicker">Delegation</div>
          <h2 className="h-display text-3xl">{c.name}</h2>
          <p className="text-xs text-[var(--ink-soft)] mt-1 max-w-xs">{c.flavor}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {s.firstDelegate === countryId && <span className="stamp gold">First Delegate</span>}
          {isActive && <span className="stamp">At The Table</span>}
          {c.redLineCrossed && <span className="stamp">Red Line X</span>}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {RESOURCES.map((resource) => (
          <div key={resource} className="resource-chip justify-between">
            <span>
              {RES_GLYPH[resource]} {RES_NAME[resource]}
            </span>
            <span className="font-bold">{c.resources[resource]}</span>
          </div>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Unrest" value={c.unrest} alarm={c.unrest >= 4} />
        <Stat label="Casualties" value={c.casualties} alarm={c.casualties >= 4} />
        <Stat label="Military" value={c.military} />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex gap-1">
          {Array.from({ length: c.treatyTokens }).map((_, index) => (
            <span key={index} className="seal" style={{ width: 24, height: 24, fontSize: '0.55rem' }}>
              ⌖
            </span>
          ))}
          {Array.from({ length: 3 - c.treatyTokens }).map((_, index) => (
            <span
              key={`e${index}`}
              className="seal"
              style={{
                width: 24,
                height: 24,
                fontSize: '0.55rem',
                background: 'transparent',
                border: '1px dashed var(--line-strong)',
                boxShadow: 'none',
              }}
            />
          ))}
        </div>
        <div className="kicker">Treaty Seals</div>
      </div>

      <div className="mt-4 border-t border-[var(--line)] pt-3">
        <div className="kicker mb-1">Red Line · {isOwner ? 'YOUR EYES ONLY' : 'CLASSIFIED'}</div>
        {isOwner ? (
          <div>
            {revealRedLine ? (
              <div className="typewriter text-sm leading-snug">{c.redLine.description}</div>
            ) : (
              <button className="btn alarm tiny" onClick={() => setRevealRedLine(true)}>
                Reveal - your eyes only
              </button>
            )}
          </div>
        ) : (
          <div className="text-xs italic text-[var(--ink-soft)]">{c.redLine.publicHint}</div>
        )}
      </div>

      {COUNTRIES[countryId]?.specialAsset && specialAsset && (
        <div className="mt-3 border-t border-[var(--line)] pt-3">
          <div className="kicker mb-1">Special Asset</div>
          <div className="text-xs">
            <div className="font-semibold">{SPECIAL_ASSETS[specialAsset].name}</div>
            <div className="italic text-[var(--ink-soft)]">{SPECIAL_ASSETS[specialAsset].describe}</div>
          </div>
          {s.phase === 'maintenance' &&
            (() => {
              const can = canPerform(s, { type: 'M_USE_SPECIAL_ASSET', from: countryId })
              return (
                <button
                  className="btn gold tiny mt-2"
                  disabled={can !== true}
                  title={can === true ? '' : can.reason}
                  onClick={() => gameStore.dispatch({ type: 'M_USE_SPECIAL_ASSET', from: countryId })}
                >
                  Use Asset
                </button>
              )
            })()}
        </div>
      )}

      {c.pendingIncome.length > 0 && (
        <div className="mt-2 text-xs text-[var(--ink-soft)] italic">
          Pending next round: {c.pendingIncome.map((income) => `+${income.amount} ${income.resource}`).join(', ')}
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, alarm }: { label: string; value: number; alarm?: boolean }) {
  return (
    <div className={`resource-chip justify-between ${alarm ? 'border-[var(--alarm)] text-[var(--alarm)]' : ''}`}>
      <span className="text-[0.62rem]">{label}</span>
      <span className="font-bold">{value}</span>
    </div>
  )
}
