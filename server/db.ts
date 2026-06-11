// Mongo client + collections, with a transparent in-memory adapter when
// MONGO_URI is unset (so local dev works without a database).
import { MongoClient } from 'mongodb'
import type { Collection, Db } from 'mongodb'
import type { GameState, ScenarioId } from '../src/game/types'

export type PlayerRecord = {
  _id: string // playerId (uuid)
  name: string
  createdAt: Date
}

export type RoomStatus = 'lobby' | 'in-progress' | 'ended'

export type RoomRecord = {
  _id: string // roomId
  scenarioId: ScenarioId
  status: RoomStatus
  // seat assignments: countryId -> playerId | null
  seats: Record<string, string | null>
  // The pure game state (only populated once status === in-progress or ended).
  gameState: GameState | null
  version: number
  createdAt: Date
  endedAt: Date | null
}

export interface DbAdapter {
  players: {
    findById: (id: string) => Promise<PlayerRecord | null>
    insert: (record: PlayerRecord) => Promise<void>
    updateName: (id: string, name: string) => Promise<void>
  }
  rooms: {
    findByScenario: (scenarioId: ScenarioId) => Promise<RoomRecord | null>
    findById: (id: string) => Promise<RoomRecord | null>
    upsert: (record: RoomRecord) => Promise<void>
    listAll: () => Promise<RoomRecord[]>
  }
}

// =====================================================================
// In-memory adapter
// =====================================================================
function makeMemoryAdapter(): DbAdapter {
  const playersMap = new Map<string, PlayerRecord>()
  const roomsMap = new Map<string, RoomRecord>()

  return {
    players: {
      async findById(id) {
        return playersMap.get(id) ?? null
      },
      async insert(record) {
        playersMap.set(record._id, record)
      },
      async updateName(id, name) {
        const p = playersMap.get(id)
        if (p) playersMap.set(id, { ...p, name })
      },
    },
    rooms: {
      async findByScenario(scenarioId) {
        void scenarioId
        for (const room of roomsMap.values()) {
          if (room.status !== 'ended') return room
        }
        return null
      },
      async findById(id) {
        return roomsMap.get(id) ?? null
      },
      async upsert(record) {
        roomsMap.set(record._id, record)
      },
      async listAll() {
        return Array.from(roomsMap.values())
      },
    },
  }
}

// =====================================================================
// Mongo adapter
// =====================================================================
function makeMongoAdapter(db: Db): DbAdapter {
  const players: Collection<PlayerRecord> = db.collection('players')
  const rooms: Collection<RoomRecord> = db.collection('rooms')

  return {
    players: {
      async findById(id) {
        return await players.findOne({ _id: id })
      },
      async insert(record) {
        await players.insertOne(record)
      },
      async updateName(id, name) {
        await players.updateOne({ _id: id }, { $set: { name } })
      },
    },
    rooms: {
      async findByScenario(scenarioId) {
        return await rooms.findOne({ scenarioId, status: { $ne: 'ended' } })
      },
      async findById(id) {
        return await rooms.findOne({ _id: id })
      },
      async upsert(record) {
        await rooms.replaceOne({ _id: record._id }, record, { upsert: true })
      },
      async listAll() {
        return await rooms.find({}).toArray()
      },
    },
  }
}

// =====================================================================
// Bootstrap
// =====================================================================
let _adapter: DbAdapter | null = null
let _client: MongoClient | null = null

export async function getDb(): Promise<DbAdapter> {
  if (_adapter) return _adapter
  const uri = process.env.MONGO_URI
  if (!uri) {
    console.log('[db] MONGO_URI not set — using in-memory adapter (state lost on restart).')
    _adapter = makeMemoryAdapter()
    return _adapter
  }
  console.log('[db] Connecting to MongoDB…')
  _client = new MongoClient(uri)
  await _client.connect()
  const dbName = new URL(uri).pathname.replace(/^\//, '') || 'on_wars_end'
  const db = _client.db(dbName)
  _adapter = makeMongoAdapter(db)
  console.log(`[db] Connected to ${dbName}.`)
  return _adapter
}

export async function closeDb() {
  if (_client) await _client.close()
}
