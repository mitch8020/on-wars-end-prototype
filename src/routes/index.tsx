import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: HomePage })

function HomePage() {
  return (
    <main className="page-wrap flow">
      <section className="hero-panel home-hero">
        <div>
          <div className="kicker">On War&apos;s End v1.0</div>
          <h1>Run the peace table.</h1>
          <p>
            A fully enforced web prototype for Scenario 0: The Cold Border. Claim a country, manage your hand, survive
            Resolution, and reveal your Treaty Token before the final round ends.
          </p>
        </div>
        <div className="button-row">
          <Link to="/lobby" className="btn primary">
            Enter lobby
          </Link>
          <Link to="/tutorial" className="btn">
            Rules
          </Link>
        </div>
      </section>

      <section className="dashboard-grid">
        <InfoCard title="Maintenance" body="Draw 5 Event cards, play one card per turn, then take Mobilize, Invest, Aid, Trade, or Skip." />
        <InfoCard title="Resolution" body="Each delegate gets one contribution window to meet military losses and the revealed Global Disaster." />
        <InfoCard title="Negotiation" body="Declare one need, offer resources, claim from the pool, or reveal a Treaty Token when your hidden win is met." />
      </section>
    </main>
  )
}

function InfoCard({ title, body }: { title: string; body: string }) {
  return (
    <section className="panel">
      <div className="kicker">Phase</div>
      <h2>{title}</h2>
      <p className="quiet">{body}</p>
    </section>
  )
}
