import { describe, expect, it } from 'vitest'
import { emptyResourceBag } from '../src/game/types'

describe('server room boundaries', () => {
  it('authorizes seats and returns viewer-redacted game state', async () => {
    const originalMongoUri = process.env.MONGO_URI
    delete process.env.MONGO_URI
    const { createPlayer } = await import('./identity')
    const { claimSeat, dispatchAction, getGameState } = await import('./rooms')

    const aravellPlayer = await createPlayer('Server Aravell')
    const tomerinPlayer = await createPlayer('Server Tomerin')

    await claimSeat('cold-border', 'aravell', aravellPlayer._id)
    await claimSeat('cold-border', 'tomerin', tomerinPlayer._id)

    const aravellView = await getGameState('cold-border', aravellPlayer._id)
    const tomerinView = await getGameState('cold-border', tomerinPlayer._id)

    expect(aravellView?.viewerCountry).toBe('aravell')
    expect(aravellView?.hand).toHaveLength(5)
    expect(aravellView?.countries.aravell.hiddenWin).toContain('2 Oil')
    expect(aravellView?.countries.tomerin.hiddenWin).toBeUndefined()
    expect(tomerinView?.countries.tomerin.hiddenWin).toContain('3 Wheat')

    const rejected = await dispatchAction('cold-border', tomerinPlayer._id, {
      type: 'TAKE_MAINTENANCE_TURN',
      country: 'aravell',
      eventCardId: 'global-unrest-down',
      eventChoice: { kind: 'none' },
      maintenanceAction: { kind: 'skip' },
    })
    expect(rejected.ok).toBe(false)

    const debug = await dispatchAction('cold-border', tomerinPlayer._id, {
      type: 'DEBUG_PATCH_COUNTRY',
      country: 'aravell',
      resources: { ...emptyResourceBag(), oil: 2 },
    })
    expect(debug.ok).toBe(true)
    if (originalMongoUri) process.env.MONGO_URI = originalMongoUri
  })
})
