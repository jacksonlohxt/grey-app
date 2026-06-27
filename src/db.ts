import Dexie, { type Table } from 'dexie'
import type { Entry, Insight, Challenge } from './types'

class GreyDatabase extends Dexie {
  entries!: Table<Entry>
  insights!: Table<Insight>
  challenges!: Table<Challenge>

  constructor() {
    super('grey-app')
    this.version(1).stores({
      entries: '++id, date, processedAt',
      insights: '++id, category, topic, createdAt, updatedAt',
      challenges: '++id, topic, resolved',
    })
  }
}

export const db = new GreyDatabase()
