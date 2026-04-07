// Tiny version-keyed broadcaster. One channel per scenarioId. Sends a JSON
// payload whenever the room state version changes; the client refetches.
import type { ServerResponse } from 'node:http'

type Subscriber = {
  res: ServerResponse
  scenarioId: string
}

const subscribers = new Set<Subscriber>()

export function subscribe(scenarioId: string, res: ServerResponse) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  res.write(`: connected\n\n`)
  // Heartbeat every 25s so proxies don't drop the connection.
  const heartbeat = setInterval(() => {
    try {
      res.write(`: ping\n\n`)
    } catch {
      /* ignored */
    }
  }, 25000)
  const sub: Subscriber = { res, scenarioId }
  subscribers.add(sub)
  res.on('close', () => {
    clearInterval(heartbeat)
    subscribers.delete(sub)
  })
}

export function broadcast(scenarioId: string, payload: { version: number; status: string }) {
  const data = `data: ${JSON.stringify(payload)}\n\n`
  for (const sub of subscribers) {
    if (sub.scenarioId === scenarioId) {
      try {
        sub.res.write(data)
      } catch {
        /* ignored */
      }
    }
  }
}
