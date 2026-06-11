import { RESOURCE_LABELS } from '../game/scenarios/scenario-0'

export function RulesReference() {
  return (
    <details className="panel rules-reference">
      <summary>Rules reference</summary>
      <div className="rules-grid">
        <section>
          <div className="kicker">Maintenance Actions</div>
          <ul>
            <li>Mobilize: 1 Steel + 1 Civilian Population + 1 Oil to gain 3 Military.</li>
            <li>Invest: 2 Capital for 5 Wheat, 4 Steel, or 3 Oil.</li>
            <li>Aid: 1 Wheat + 1 Capital to claim up to 3 Refugees.</li>
            <li>Trade: Capital to commodity, or commodity to Capital, using the chart.</li>
          </ul>
        </section>
        <section>
          <div className="kicker">Trade Rates</div>
          <ul>
            <li>1 Capital = 1 {RESOURCE_LABELS.wheat}</li>
            <li>2 Capital = 1 {RESOURCE_LABELS.steel}</li>
            <li>3 Capital = 1 {RESOURCE_LABELS.oil}</li>
          </ul>
        </section>
        <section>
          <div className="kicker">Upgrade Cycle</div>
          <pre>{'Capital -> Wheat\n   ^        |\n   |        v\n  Oil <- Steel'}</pre>
        </section>
        <section>
          <div className="kicker">Loss Checks</div>
          <ul>
            <li>Any Civilian Population or Military reaches 0.</li>
            <li>Refugee Pool goes above 10.</li>
            <li>Global Unrest reaches 7.</li>
            <li>Aravell Oil reaches 0.</li>
            <li>Tomerin loses when Global Unrest reaches 6.</li>
          </ul>
        </section>
      </div>
    </details>
  )
}
