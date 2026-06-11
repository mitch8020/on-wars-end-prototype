import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Identity } from '../api/client'

type IdentityState = { status: 'loading' | 'needs-name' | 'ready'; identity: Identity | null; error: string | null }

export function IdentityGate({
  children,
  secondaryAction,
}: {
  children: React.ReactNode
  secondaryAction?: React.ReactNode
}) {
  const [state, setState] = useState<IdentityState>({ status: 'loading', identity: null, error: null })
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    void api.getIdentity().then((identity) => {
      setState({ status: identity ? 'ready' : 'needs-name', identity, error: null })
    })
  }, [])

  async function submit() {
    if (!name.trim()) return
    setSubmitting(true)
    try {
      const identity = await api.createIdentity(name.trim())
      setState({ status: 'ready', identity, error: null })
    } catch (err) {
      setState({ status: 'needs-name', identity: null, error: (err as Error).message })
    } finally {
      setSubmitting(false)
    }
  }

  if (state.status === 'loading') {
    return (
      <main className="page-wrap flow">
        <p className="notice">Connecting to the room...</p>
      </main>
    )
  }

  if (state.status === 'needs-name') {
    return (
      <div className="scrim">
        <section className="panel identity-panel">
          <div className="classification">Credentials Required</div>
          <label>
            Delegate name
            <input
              type="text"
              placeholder="e.g. Mira"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void submit()
              }}
              autoFocus
            />
          </label>
          {state.error && <p className="error">{state.error}</p>}
          <div className="button-row">
            <button className="btn primary" disabled={submitting || !name.trim()} onClick={submit}>
              {submitting ? 'Entering...' : 'Enter the building'}
            </button>
            {secondaryAction}
          </div>
        </section>
      </div>
    )
  }

  return <>{children}</>
}
