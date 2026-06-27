import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { Challenge } from '../types'

export function useChallenges(): Challenge[] {
  return useLiveQuery(() => db.challenges.toArray(), []) ?? []
}

export function useUnresolvedChallenges(): Challenge[] {
  return useLiveQuery(() => db.challenges.where('resolved').equals(0).toArray(), []) ?? []
}
