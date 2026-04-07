import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/tutorial')({ component: Tutorial })

function Tutorial() {
  return (
    <main className="page-wrap pt-10 pb-20">
      <div className="dossier p-8 mb-6">
        <div className="classification mb-5">Delegate Briefing — How To Negotiate</div>
        <div className="kicker mb-2">Tutorial · Scenario 0 — The Cold Border</div>
        <h1 className="h-display text-5xl mb-3 leading-[0.95]">Sit at the table.</h1>
        <p className="typewriter text-sm max-w-2xl text-[var(--ink-soft)] leading-relaxed">
          You and one other delegate are the only people in the building who can end this war. Your generals want one more
          season. Your treasury wants none. You have a folder of three concessions you may make and two you may not. You have
          a private lose condition the other side does not know. You have a clock.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to="/lobby" className="btn primary">▶ Play Scenario 0</Link>
          <Link to="/" className="btn">← Home</Link>
        </div>
      </div>

      <Section kicker="The Goal" title="Win the room. Save the country.">
        <p>
          <em>On War&apos;s End</em> is fully cooperative. To win you must, together, meet <strong>three shared conditions</strong>{' '}
          at the moment the game ends:
        </p>
        <ol className="list">
          <li><strong>Ceasefire signed.</strong> A binding Ceasefire Treaty exists between every pair of belligerents.</li>
          <li><strong>Refugee Corridor floor.</strong> The corridor must be open and hold at least <strong>3 humanitarian markers</strong>.</li>
          <li><strong>Stable countries.</strong> No country&apos;s casualties exceed <strong>4</strong>; no country&apos;s capital reaches <strong>0</strong>.</li>
        </ol>
        <p>
          Then — and only then — each country checks its <strong className="text-[var(--alarm)]">red line</strong>. A red line is a
          private mechanical threshold a country&apos;s government cannot survive. If even one red line was crossed at any point during play,
          the shared win turns into a <strong>Stalemate</strong>: the treaty is signed but the country that signed it no longer exists.
        </p>
      </Section>

      <Section kicker="Anatomy Of A Round" title="Two phases. One escalation step.">
        <div className="grid sm:grid-cols-3 gap-4">
          <PhaseCard
            tag="Phase A"
            name="Convention"
            body="Turn-based. The First Delegate speaks first; play passes clockwise. Each formal action spends one Session step. When the Session Track empties, the Convention adjourns. Free table talk is allowed at any time — but talk does not bind. Only tabled actions move state."
          />
          <PhaseCard
            tag="Phase B"
            name="Maintenance"
            body="Simultaneous. Each delegate works their own country board. Resolve any treaty obligations that come due, take up to 2 Maintenance actions, then declare yourself done. No new offers can be tabled here."
          />
          <PhaseCard
            tag="Step C"
            name="Escalation"
            body="Escalation advances. The Winter Clock ticks down. A Crisis card is drawn and resolved on the world. After the Twist fires, a Provocation is also drawn — and Provocations ignore treaties. Then the round advances and the First Delegate rotates."
          />
        </div>
      </Section>

      <Section kicker="Convention Actions" title="What you can do at the table.">
        <ul className="list">
          <li><strong>Table Offer.</strong> Propose a transfer, restriction, or concession to one or more delegates. The named parties must Accept, Decline, or Counter. <em>Accepted offers move resources, but they are not binding.</em></li>
          <li><strong>Counter-Offer.</strong> A new set of terms in response to an Offer at you. The chain caps at 3 counters; after that the offer fails.</li>
          <li><strong>Propose Treaty (1 Seal).</strong> Pay one Treaty token. Write the terms on a treaty card. Both parties sign. The treaty is now <strong>binding</strong> — its terms execute mechanically every Phase B until fulfilled, expired, or broken. Only treaties count toward the Ceasefire win condition.</li>
          <li><strong>Call Motion.</strong> Propose a global rule change (e.g. open the Refugee Corridor, call the vote to end the game). Every delegate votes Aye or Nay. Motions require <strong>unanimous Aye</strong>. A failed Motion advances Escalation by 1 — Motions are not free.</li>
          <li><strong>Yield.</strong> Pass without acting. A full round of consecutive Yields ends the Convention.</li>
          <li><strong>Walk Out.</strong> Leave the Convention for the rest of this Phase A. Escalation +1. Use sparingly.</li>
        </ul>
      </Section>

      <Section kicker="Maintenance Actions" title="What it costs the country.">
        <ul className="list">
          <li><strong>Mobilize</strong> — 1 Steel + 1 Capital. +1 Military, +1 Unrest. Reduces casualties next round. <em>Generals are reassured. The cities are not.</em></li>
          <li><strong>Invest</strong> — 2 Capital. Pick a resource; gain 1 of it next round. Factories spinning up.</li>
          <li><strong>Aid</strong> — 1 Wheat + 1 Capital. Place 1 Humanitarian marker on yourself or the Refugee Corridor (if open).</li>
          <li><strong>Intelligence</strong> — 1 Capital. Look at the top 2 Crisis cards. Information you may share — or lie about.</li>
          <li><strong>Stand Down</strong> — Free. -1 Military, -1 Unrest. The only way to lower Unrest without a treaty.</li>
          <li><strong>Special Asset</strong> — Once per round. Aravell&apos;s <em>Northern Granaries</em> trades 2 Wheat → 1 Capital. Tomerin&apos;s <em>Refineries</em> trades 2 Oil → 1 Steel. Tempting — but consuming the resource the other side desperately needs.</li>
        </ul>
      </Section>

      <Section kicker="The Pressure" title="Five things ticking against you.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Fact title="Escalation Track (▲)">
            Starts at 2. Advances every round and on most failures. Thresholds at 3, 6, and 9 fire effects. At <strong>6</strong> the Twist Envelope opens.
          </Fact>
          <Fact title="Winter Clock (❄)">
            Starts at 10. Ticks down by 1 every Escalation Step. When the Winter Clock meets the Escalation marker, the pass closes and the game ends in <strong>immediate Defeat</strong>.
          </Fact>
          <Fact title="Treaty Tokens (⌖)">
            You start with 3 gold seals. Every binding treaty costs one. If both delegations spend all their seals without signing a Ceasefire, the game ends in Defeat.
          </Fact>
          <Fact title="Round Limit">
            Six rounds. The Winter Clock will end the game on round 6 if nothing else does first.
          </Fact>
          <Fact title="The Convoy">
            A seeded Crisis card and a Twist Envelope. Around the time you think you have a deal, you will discover that the war you are in is partly a war someone else is having for you.
          </Fact>
          <Fact title="Your Red Line">
            Private. Mechanical. Once crossed it does not heal — even if you win the room. Negotiate as if your government&apos;s survival depends on it. Because it does.
          </Fact>
        </div>
      </Section>

      <Section kicker="A Suggested Opening" title="What to do in Round 1.">
        <ol className="list">
          <li>Read your country&apos;s board carefully. Click <strong>Reveal — your eyes only</strong> on the red line. Note the threshold. Do not say it out loud.</li>
          <li>Look at what the other country needs and what you have a surplus of. The Cold Border is a trade puzzle wearing a war.</li>
          <li>Table a small Offer first — a single resource transfer, immediate. Get a feel for whether they Accept, Decline, or Counter.</li>
          <li>If the Offer is accepted, consider upgrading it to a <strong>binding Treaty</strong> on your next turn — but only if you actually need the future obligation enforced. Treaty tokens are precious.</li>
          <li>Call the <strong>Open Refugee Corridor</strong> Motion early. A failed Motion costs Escalation, but the corridor must be open before any Aid action can fill it — and you need 3 Humanitarian markers in there to win.</li>
          <li>End the Convention. In Phase B, take Maintenance actions that defer your red line, not actions that show off your special asset.</li>
        </ol>
      </Section>

      <Section kicker="Reading The Board" title="What every track means at a glance.">
        <ul className="list">
          <li><strong>Session</strong> — How many actions remain at the table this round. When it hits 0, the Convention adjourns.</li>
          <li><strong>Escalation ▲</strong> — How bad the world is getting. The marker moves toward the Winter Clock.</li>
          <li><strong>Winter ❄</strong> — How much time the pass has left. The marker moves toward Escalation.</li>
          <li><strong>Refugee Corridor</strong> — Closed until a Motion opens it; then needs 3 Aid actions placed there to count for the win.</li>
          <li><strong>Treaty Seals (⌖)</strong> — Your binding-deal currency. Three per delegation. Spend deliberately.</li>
          <li><strong>Red Flag</strong> — Appears if a country&apos;s red line is crossed. Does not heal. Stalemate is now possible even if you win the room.</li>
        </ul>
      </Section>

      <Section kicker="Operator Console" title="Press ` to open the debug panel.">
        <p>
          The prototype ships with a built-in operator console for playtesting. Press the <span className="mono">`</span> backtick key
          (anywhere outside an input) to open it.
        </p>
        <ul className="list">
          <li><strong>State / Log / Force / I/O</strong> tabs — full game state, recent actions, force phase or escalation, snapshot to clipboard.</li>
          <li><strong>Ctrl+Z / Ctrl+Shift+Z</strong> — Undo and redo across phase boundaries.</li>
          <li><strong>Force Action</strong> — jump to any phase, set Escalation directly, patch a country&apos;s resources, or trigger the Twist Envelope.</li>
          <li><strong>Snapshot</strong> — copy the current state to clipboard, paste it back later to resume.</li>
        </ul>
      </Section>

      <div className="dossier p-8 text-center">
        <div className="classification mb-4">End Of Briefing</div>
        <p className="typewriter text-sm mb-4 max-w-xl mx-auto">
          The clock is in the corner of the room. No one is allowed to look at it. You are allowed to lie, threaten, plead, joke,
          and reconsider. You are <em>not</em> allowed to forget what your country needs to survive.
        </p>
        <Link to="/lobby" className="btn primary">▶ Sit at the table</Link>
      </div>
    </main>
  )
}

function Section({ kicker, title, children }: { kicker: string; title: string; children: React.ReactNode }) {
  return (
    <section className="dossier p-7 mb-5">
      <div className="kicker mb-2">{kicker}</div>
      <h2 className="h-display text-3xl mb-4">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-[var(--ink-soft)]">{children}</div>
    </section>
  )
}

function PhaseCard({ tag, name, body }: { tag: string; name: string; body: string }) {
  return (
    <div className="dossier p-4">
      <span className="stamp">{tag}</span>
      <h3 className="h-display text-2xl mt-2 mb-1">{name}</h3>
      <p className="text-xs typewriter leading-relaxed">{body}</p>
    </div>
  )
}

function Fact({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="dossier p-4">
      <div className="kicker mb-1">{title}</div>
      <p className="text-sm typewriter leading-relaxed m-0">{children}</p>
    </div>
  )
}
