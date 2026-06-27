import { useState } from 'react'
import { db } from '../db'
import type { Challenge } from '../types'

interface ChallengeCardProps {
  challenge: Challenge
}

export function ChallengeCard({ challenge }: ChallengeCardProps) {
  const [response, setResponse] = useState(challenge.userResponse ?? '')
  const [saving, setSaving] = useState(false)
  const [collapsed, setCollapsed] = useState(challenge.resolved)

  async function handleResolve() {
    setSaving(true)
    await db.challenges.update(challenge.id!, {
      resolved: true,
      userResponse: response.trim() || undefined,
    })
    setSaving(false)
    setCollapsed(true)
  }

  if (collapsed && challenge.resolved) {
    return (
      <div
        className="border border-gray-700 rounded-xl px-4 py-3 flex items-center justify-between cursor-pointer hover:border-gray-500 transition-colors"
        onClick={() => setCollapsed(false)}
      >
        <span className="text-gray-400 text-sm">{challenge.topic}</span>
        <span className="text-emerald-400 text-xs font-medium">Resolved &darr;</span>
      </div>
    )
  }

  return (
    <div className="border border-amber-600/50 bg-amber-900/10 rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-white font-semibold text-base">{challenge.topic}</h3>
        {challenge.resolved && (
          <button
            onClick={() => setCollapsed(true)}
            className="text-gray-400 hover:text-white text-sm transition-colors"
          >
            Collapse
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-gray-800 rounded-lg p-3">
          <div className="text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wide">
            Old idea
          </div>
          <p className="text-gray-200 text-sm leading-relaxed">{challenge.oldText}</p>
        </div>
        <div className="bg-gray-800 rounded-lg p-3">
          <div className="text-xs font-medium text-amber-400 mb-1.5 uppercase tracking-wide">
            New idea
          </div>
          <p className="text-gray-200 text-sm leading-relaxed">{challenge.newText}</p>
        </div>
      </div>

      {!challenge.resolved && (
        <>
          <div>
            <div className="text-xs font-medium text-gray-400 mb-1.5">
              What do you really think?
            </div>
            <textarea
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              placeholder="Write your reflection…"
              className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-100 placeholder:text-gray-500 focus:outline-none focus:border-amber-500 resize-none min-h-[80px]"
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleResolve}
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              {saving ? 'Saving…' : 'Resolve'}
            </button>
          </div>
        </>
      )}

      {challenge.resolved && challenge.userResponse && (
        <div className="bg-emerald-900/20 border border-emerald-700/40 rounded-lg p-3">
          <div className="text-xs font-medium text-emerald-400 mb-1">Your resolution</div>
          <p className="text-gray-200 text-sm">{challenge.userResponse}</p>
        </div>
      )}
    </div>
  )
}
