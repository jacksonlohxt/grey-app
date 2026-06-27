export type Category =
  | 'Ideology'
  | 'Ideas'
  | 'Worldview'
  | 'Relationships'
  | 'Work & Projects'
  | 'Emotions'
  | 'Habits'
  | 'Observations'
  | string // allow Claude to create new categories

export interface Entry {
  id?: number
  date: string
  rawText: string
  processedAt?: string
}

export interface Insight {
  id?: number
  category: Category
  topic: string
  ideaText: string
  entryIds: number[]
  createdAt: string
  updatedAt: string
}

export interface Challenge {
  id?: number
  topic: string
  oldInsightId: number
  newInsightId: number
  oldText: string
  newText: string
  resolved: boolean
  userResponse?: string
}

export interface ExtractedInsight {
  category: Category
  topic: string
  ideaText: string
}

export type ComparisonResult = {
  match: 'same' | 'evolved' | 'different'
  analysis: string
}
