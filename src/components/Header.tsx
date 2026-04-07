import { Link } from '@tanstack/react-router'
import ThemeToggle from './ThemeToggle'

export default function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line-strong)] bg-[var(--paper)] px-4">
      <nav className="page-wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
        <Link to="/" className="flex items-center gap-2 no-underline text-[var(--ink)]">
          <span className="seal" style={{ width: 28, height: 28, fontSize: '0.55rem' }}>OWE</span>
          <span className="display text-lg leading-none">On War&apos;s End</span>
          <span className="kicker">v0.1</span>
        </Link>
        <div className="ml-auto flex items-center gap-4">
          <Link to="/" className="nav-link" activeProps={{ className: 'nav-link is-active' }}>
            Home
          </Link>
          <Link to="/lobby" className="nav-link" activeProps={{ className: 'nav-link is-active' }}>
            Lobby
          </Link>
          <Link to="/tutorial" className="nav-link" activeProps={{ className: 'nav-link is-active' }}>
            Tutorial
          </Link>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
