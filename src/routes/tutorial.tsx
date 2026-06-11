import { createFileRoute, Link } from '@tanstack/react-router'
import { RulesReference } from '../ui/RulesReference'

export const Route = createFileRoute('/tutorial')({ component: TutorialPage })

function TutorialPage() {
  return (
    <main className="page-wrap flow">
      <section className="hero-panel">
        <div>
          <div className="kicker">How To Play</div>
          <h1>Maintenance. Resolution. Negotiation.</h1>
          <p>
            Everyone is a diplomat. The table wins together by meeting hidden asymmetric win conditions and revealing all
            Treaty Tokens before the final round ends.
          </p>
        </div>
        <Link to="/lobby" className="btn primary">
          Play Scenario 0
        </Link>
      </section>

      <section className="dashboard-grid">
        <RuleCard title="Avoid collapse" body="No country can hit 0 Civilian Population or 0 Military. Refugees above 10 or Global Unrest at 7 ends the game." />
        <RuleCard title="Pay the war" body="Resolution requires military losses modified by Global Unrest and the resource listed on the Global Disaster card." />
        <RuleCard title="Reveal peace" body="During the Need Step, name one resource you need or reveal your Treaty Token if your hidden win condition is met." />
      </section>

      <RulesReference />
    </main>
  )
}

function RuleCard({ title, body }: { title: string; body: string }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      <p className="quiet">{body}</p>
    </section>
  )
}
