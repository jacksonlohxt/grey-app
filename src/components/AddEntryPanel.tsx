import { useState } from 'react'
import { db } from '../db'
import { extractInsights, compareIdeas } from '../api/claude'
import type { Insight } from '../types'

interface AddEntryPanelProps {
  onClose: () => void
}

interface ProcessResult {
  insightsExtracted: number
  challengesCreated: number
}

export function AddEntryPanel({ onClose }: AddEntryPanelProps) {
  const [text, setText] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [status, setStatus] = useState<'idle' | 'processing' | 'done' | 'error'>('idle')
  const [result, setResult] = useState<ProcessResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleProcess() {
    if (!text.trim()) return
    setStatus('processing')
    setError(null)
    setResult(null)

    let entryId: number | undefined
    const createdInsightIds: number[] = []
    const createdChallengeIds: number[] = []
    try {
      const extracted = await extractInsights(text)

      // Collapse insights that share a normalized topic within this single
      // entry so one topic produces at most one new insight/challenge, keeping
      // the one-node-per-topic invariant intact.
      const dedupedByTopic = new Map<string, (typeof extracted)[number]>()
      for (const ext of extracted) {
        dedupedByTopic.set(ext.topic.toLowerCase().trim(), ext)
      }
      const deduped = [...dedupedByTopic.values()]

      // Only write the entry after Claude succeeds to avoid orphan rows
      entryId = (await db.entries.add({ date, rawText: text })) as number

      let challengesCreated = 0
      let insightsExtracted = 0

      for (const ext of deduped) {
        const normalizedTopic = ext.topic.toLowerCase().trim()

        // Pick the most recently stored insight for this topic so comparison
        // is always against the latest version, not the original.
        const existing = await db.insights
          .filter(
            (i: Insight) =>
              i.topic.toLowerCase().trim() === normalizedTopic &&
              !createdInsightIds.includes(i.id!),
          )
          .toArray()
        const closeMatch = existing.sort((a, b) => (b.id ?? 0) - (a.id ?? 0))[0]

        if (closeMatch) {
          const comparison = await compareIdeas(closeMatch.ideaText, ext.ideaText, ext.topic)

          if (comparison.match !== 'same') {
            const newInsightId = (await db.insights.add({
              category: ext.category,
              topic: ext.topic,
              ideaText: ext.ideaText,
              entryIds: [...closeMatch.entryIds, entryId],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            })) as number
            createdInsightIds.push(newInsightId)

            const newChallengeId = (await db.challenges.add({
              topic: ext.topic,
              oldInsightId: closeMatch.id!,
              newInsightId,
              oldText: closeMatch.ideaText,
              newText: ext.ideaText,
              resolved: false,
            })) as number
            createdChallengeIds.push(newChallengeId)
            challengesCreated++
          }
          insightsExtracted++
        } else {
          const newInsightId = (await db.insights.add({
            category: ext.category,
            topic: ext.topic,
            ideaText: ext.ideaText,
            entryIds: [entryId],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })) as number
          createdInsightIds.push(newInsightId)
          insightsExtracted++
        }
      }

      await db.entries.update(entryId, { processedAt: new Date().toISOString() })

      setResult({ insightsExtracted, challengesCreated })
      setStatus('done')
    } catch (err) {
      // Roll back everything written so far if processing failed partway
      // through, so no insight/challenge row is left pointing at a deleted entry
      await db.challenges.bulkDelete(createdChallengeIds).catch(() => undefined)
      await db.insights.bulkDelete(createdInsightIds).catch(() => undefined)
      if (entryId !== undefined) {
        await db.entries.delete(entryId).catch(() => undefined)
      }
      setError(err instanceof Error ? err.message : 'Unknown error')
      setStatus('error')
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl w-full max-w-2xl flex flex-col gap-4 p-6 shadow-2xl border border-gray-700">
        <div className="flex items-center justify-between">
          <h2 className="text-white text-xl font-semibold">Add Diary Entry</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-gray-300 text-sm font-medium">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-gray-800 text-white border border-gray-600 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-indigo-500"
          />
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your diary entry here…"
          className="bg-gray-800 text-gray-100 border border-gray-600 rounded-xl p-4 text-sm min-h-[240px] resize-y focus:outline-none focus:border-indigo-500 placeholder:text-gray-500"
        />

        {status === 'done' && result && (
          <div className="bg-emerald-900/40 border border-emerald-600 rounded-lg px-4 py-3 text-emerald-300 text-sm">
            Extracted <strong>{result.insightsExtracted}</strong> insights.{' '}
            {result.challengesCreated > 0
              ? `Created ${result.challengesCreated} challenge${result.challengesCreated !== 1 ? 's' : ''} from evolved ideas.`
              : 'No contradictions found.'}
          </div>
        )}

        {status === 'error' && error && (
          <div className="bg-red-900/40 border border-red-600 rounded-lg px-4 py-3 text-red-300 text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-gray-300 hover:text-white hover:bg-gray-700 transition-colors text-sm"
          >
            {status === 'done' ? 'Close' : 'Cancel'}
          </button>
          {status !== 'done' && (
            <button
              onClick={handleProcess}
              disabled={status === 'processing' || !text.trim()}
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors flex items-center gap-2"
            >
              {status === 'processing' && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
              )}
              {status === 'processing' ? 'Processing…' : 'Process'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
