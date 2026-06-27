import Anthropic from '@anthropic-ai/sdk'
import type { Category, ComparisonResult, ExtractedInsight } from '../types'

const MODEL = 'claude-sonnet-4-6'

const CATEGORIES: Category[] = [
  'Ideology',
  'Ideas',
  'Worldview',
  'Relationships',
  'Work & Projects',
  'Emotions',
  'Habits',
  'Observations',
]

function getClient(): Anthropic {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('VITE_ANTHROPIC_API_KEY is not set')
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
}

export async function extractInsights(diaryText: string): Promise<ExtractedInsight[]> {
  const client = getClient()

  const systemPrompt = `You are an insight extractor. Given a diary entry, identify the key ideas, beliefs, observations, and thoughts expressed by the author.

Return a JSON array of insight objects. Each insight should have:
- category: one of [${CATEGORIES.map((c) => `"${c}"`).join(', ')}]. Only use a different category name if none of these fit.
- topic: a concise 3-6 word label for this idea (e.g., "Morning routine effectiveness", "Views on remote work")
- ideaText: a clear, 1-3 sentence summary of the idea as expressed in the diary

Return ONLY valid JSON array, no other text. Example:
[{"category":"Ideas","topic":"Value of deep work","ideaText":"The author believes..."}]`

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Extract insights from this diary entry:\n\n${diaryText}`,
      },
    ],
  })

  const block = response.content[0]
  const text = block && block.type === 'text' ? block.text : ''
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  const parsed = JSON.parse(cleaned)
  if (
    !Array.isArray(parsed) ||
    !parsed.every(
      (item) =>
        item &&
        typeof item.category === 'string' &&
        typeof item.topic === 'string' &&
        typeof item.ideaText === 'string',
    )
  ) {
    throw new Error('Claude returned an unexpected shape for extracted insights')
  }
  return parsed as ExtractedInsight[]
}

export async function compareIdeas(
  oldIdea: string,
  newIdea: string,
  topic: string,
): Promise<ComparisonResult> {
  const client = getClient()

  const systemPrompt = `You compare two versions of the same person's idea on a topic to determine if their thinking has evolved.

Return ONLY valid JSON with:
- match: "same" if the ideas are essentially identical, "evolved" if there's meaningful growth/refinement, "different" if the position has significantly changed or contradicted
- analysis: 1-2 sentences explaining the relationship between the ideas`

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 512,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Topic: ${topic}\n\nOld idea: ${oldIdea}\n\nNew idea: ${newIdea}`,
      },
    ],
  })

  const block = response.content[0]
  const text = block && block.type === 'text' ? block.text : ''
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  const parsed = JSON.parse(cleaned)
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !['same', 'evolved', 'different'].includes(parsed.match)
  ) {
    throw new Error('Claude returned an unexpected shape for idea comparison')
  }
  return parsed as ComparisonResult
}
