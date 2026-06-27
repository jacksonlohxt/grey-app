import { useState, useCallback } from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import { Mindmap } from './components/Mindmap'
import { AddEntryPanel } from './components/AddEntryPanel'
import { ChallengesPage } from './components/ChallengesPage'
import { useUnresolvedChallenges } from './hooks/useChallenges'
import type { Insight } from './types'

function MindmapPage() {
  const [showAddEntry, setShowAddEntry] = useState(false)
  const [selectedInsight, setSelectedInsight] = useState<Insight | null>(null)
  const unresolvedChallenges = useUnresolvedChallenges()

  const handleSelectInsight = useCallback((insight: Insight) => {
    setSelectedInsight(insight)
  }, [])

  return (
    <div className="w-screen h-screen bg-gray-950 flex flex-col overflow-hidden">
      <header className="flex items-center justify-between px-5 py-3 border-b border-gray-800 z-10 flex-shrink-0">
        <span className="text-white font-bold text-lg tracking-tight">Grey</span>
        <div className="flex items-center gap-3">
          <Link
            to="/challenges"
            className="relative text-gray-300 hover:text-white text-sm transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-800"
          >
            Challenges
            {unresolvedChallenges.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-xs font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {unresolvedChallenges.length}
              </span>
            )}
          </Link>
          <button
            onClick={() => setShowAddEntry(true)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors"
          >
            + Add Diary Entry
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        <div className="flex-1 h-full">
          <Mindmap onSelectInsight={handleSelectInsight} />
        </div>

        {selectedInsight && (
          <aside className="absolute right-0 top-0 h-full w-80 bg-gray-900 border-l border-gray-700 flex flex-col overflow-y-auto z-10">
            <div className="flex items-start justify-between p-4 border-b border-gray-700">
              <div>
                <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">
                  {selectedInsight.category}
                </span>
                <h2 className="text-white font-semibold mt-0.5">{selectedInsight.topic}</h2>
              </div>
              <button
                onClick={() => setSelectedInsight(null)}
                className="text-gray-400 hover:text-white text-xl leading-none ml-2 mt-0.5"
              >
                &times;
              </button>
            </div>
            <div className="p-4 flex-1">
              <p className="text-gray-200 text-sm leading-relaxed">{selectedInsight.ideaText}</p>
              <div className="mt-4 text-xs text-gray-500">
                Last updated {new Date(selectedInsight.updatedAt).toLocaleDateString()}
              </div>
            </div>
          </aside>
        )}
      </div>

      {showAddEntry && <AddEntryPanel onClose={() => setShowAddEntry(false)} />}
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MindmapPage />} />
      <Route path="/challenges" element={<ChallengesPage />} />
    </Routes>
  )
}
