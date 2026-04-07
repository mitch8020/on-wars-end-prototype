import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Identity } from '../api/client'

type State = { status: 'loading' | 'needs-name' | 'ready'; identity: Identity | null; error: string | null }

let _identity: Identity | null = null

export function getIdentity(): Identity | null {
  return _identity
}

export function IdentityGate({
  children,
  secondaryAction,
}: {
  children: React.ReactNode
  secondaryAction?: React.ReactNode
}) {
  const [s, setS] = useState<State>({ status: 'loading', identity: null, error: null })
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    void api.getIdentity().then((id) => {
      _identity = id
      setS({ status: id ? 'ready' : 'needs-name', identity: id, error: null })
    })
  }, [])

  async function submit() {
    if (!name.trim()) return
    setSubmitting(true)
    try {
      const id = await api.createIdentity(name.trim())
      _identity = id
      setS({ status: 'ready', identity: id, error: null })
    } catch (err) {
      setS({ status: 'needs-name', identity: null, error: (err as Error).message })
    } finally {
      setSubmitting(false)
    }
  }

  if (s.status === 'loading') {
    return (
      <div className="page-wrap pt-20 text-center">
        <div className="kicker">Connecting to the convention…</div>
      </div>
    )
  }
  if (s.status === 'needs-name') {
    return (
      <div className="scrim">
        <div className="dossier max-w-md w-full p-7" onClick={(e) => e.stopPropagation()}>
          <div className="classification mb-5">Credentials Required — Convention Floor</div>
          <div className="kicker mb-1">Delegate Name</div>
          <p className="text-xs italic text-[var(--ink-soft)] mb-3">
            How shall the room address you? You can use a real name or a code name. The room will remember.
          </p>
          <input
            type="text"
            className="w-full mb-3"
            placeholder="e.g. Mira Halvern"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void submit()
            }}
            autoFocus
          />
          {s.error && <div className="text-[var(--alarm)] typewriter text-xs mb-3">{s.error}</div>}
          <div className="flex flex-wrap gap-2">
            <button className="btn primary flex-1" disabled={submitting || !name.trim()} onClick={submit}>
              {submitting ? 'Issuing credentials…' : 'Enter the building'}
            </button>
            {secondaryAction}
          </div>
        </div>
      </div>
    )
  }
  return <>{children}</>
}
