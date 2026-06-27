import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { Insight } from '../types'

export function useInsights(): Insight[] {
  return useLiveQuery(() => db.insights.toArray(), []) ?? []
}

export function useInsightsByCategory(): Record<string, Insight[]> {
  const insights = useInsights()
  return useMemo(
    () =>
      insights.reduce<Record<string, Insight[]>>((acc, insight) => {
        if (!acc[insight.category]) acc[insight.category] = []
        acc[insight.category].push(insight)
        return acc
      }, {}),
    [insights],
  )
}
