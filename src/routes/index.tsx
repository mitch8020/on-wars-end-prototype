import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Landing })

function Landing() {
  return (
    <main className="page-wrap pt-12 pb-20">
      <div className="dossier p-10 relative">
        <div className="classification mb-6">Confidential — Delegate Eyes Only</div>

        <div className="kicker mb-2">A Cooperative Negotiation Game</div>
        <h1 className="h-display text-6xl leading-[0.95] mb-4 max-w-3xl">
          On War&apos;s End
        </h1>
        <p className="typewriter text-base max-w-2xl mb-2 leading-relaxed">
          You are the leader of a country that cannot afford another year of the war. Neither can the country across the table.
        </p>
        <p className="typewriter text-sm max-w-2xl text-[var(--ink-soft)] mb-8">
          Your generals want one more season. Your treasury wants none. You have a folder in front of you with three concessions you are authorized to make and two you are not. You have a private lose condition the others do not know. You have a clock.
        </p>

        <div className="flex flex-wrap gap-3 items-center">
          <Link to="/play" className="btn primary">
            ▶ Sit at the table
          </Link>
          <Link to="/about" className="btn">
            About this prototype
          </Link>
          <span className="stamp gold">v0.1 Prototype</span>
          <span className="stamp">Scenario 0 — Cold Border</span>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mt-6">
        {[
          { k: 'PHASE A', t: 'Convention', d: 'Tabled offers, counter-offers, motions, and binding treaty cards. Talk is free; commitments are state.' },
          { k: 'PHASE B', t: 'Maintenance', d: 'Each country resolves its own board: mobilize, invest, aid, intelligence, stand down. Asynchronous.' },
          { k: 'ESCALATION', t: 'The Step', d: 'A crisis card. The Winter Clock. The threshold that will not wait. The convoy you did not ask for.' },
        ].map((c) => (
          <div key={c.k} className="dossier p-5">
            <div className="kicker mb-2">{c.k}</div>
            <h2 className="h-display text-2xl mb-2">{c.t}</h2>
            <p className="text-sm typewriter text-[var(--ink-soft)]">{c.d}</p>
          </div>
        ))}
      </div>
    </main>
  )
}
