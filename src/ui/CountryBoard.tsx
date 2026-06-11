import { RESOURCE_LABELS } from '../game/scenarios/scenario-0'
import type { CountryId, Resource } from '../game/types'
import { RESOURCES } from '../game/types'
import { useGameState } from '../store/gameStore'

export function CountryBoard({ countryId }: { countryId: CountryId }) {
  const state = useGameState()
  const country = state.countries[countryId]
  const isViewer = state.viewerCountry === countryId
  const isActive = state.activeCountry === countryId && state.phase !== 'ended'

  return (
    <section className={`panel country-board ${isActive ? 'is-active' : ''}`}>
      <div className="panel-head">
        <div>
          <div className="kicker">{country.subtitle}</div>
          <h2>{country.name}</h2>
        </div>
        <span className={`treaty-token ${country.treatyTokenRevealed ? 'revealed' : ''}`}>
          {country.treatyTokenRevealed ? 'Treaty Ready' : 'Token Hidden'}
        </span>
      </div>

      <p className="quiet">{country.publicPressure}</p>

      <div className="resource-grid">
        {RESOURCES.map((resource) => (
          <ResourceMeter key={resource} label={RESOURCE_LABELS[resource]} value={country.resources[resource]} resource={resource} />
        ))}
      </div>

      <div className="stat-grid">
        <div>
          <span>Civilian Population</span>
          <strong>{country.civilianPopulation}</strong>
        </div>
        <div>
          <span>Military</span>
          <strong>{country.military}</strong>
        </div>
      </div>

      <div className="hidden-box">
        <div className="kicker">{isViewer ? 'Your Hidden Conditions' : 'Hidden Conditions'}</div>
        {country.hiddenWin ? (
          <p>
            <strong>Win:</strong> {country.hiddenWin}
          </p>
        ) : (
          <p className="quiet">Win condition not revealed to you.</p>
        )}
        {country.hiddenLose ? (
          <p>
            <strong>Lose:</strong> {country.hiddenLose}
          </p>
        ) : (
          <p className="quiet">Lose condition not revealed to you.</p>
        )}
      </div>
    </section>
  )
}

function ResourceMeter({ label, value, resource }: { label: string; value: number; resource: Resource }) {
  return (
    <div className={`resource-chip ${resource}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
