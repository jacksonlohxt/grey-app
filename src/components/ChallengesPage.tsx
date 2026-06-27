import { Link } from 'react-router-dom'
import { useChallenges } from '../hooks/useChallenges'
import { ChallengeCard } from './ChallengeCard'

export function ChallengesPage() {
  const challenges = useChallenges()
  const unresolved = challenges.filter((c) => !c.resolved)
  const resolved = challenges.filter((c) => c.resolved)

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="text-gray-400 hover:text-white transition-colors text-sm flex items-center gap-1"
          >
            &larr; Mindmap
          </Link>
          <h1 className="text-lg font-semibold">Challenges</h1>
        </div>
        {unresolved.length > 0 && (
          <span className="bg-amber-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
            {unresolved.length}
          </span>
        )}
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-4">
        {challenges.length === 0 && (
          <div className="text-center text-gray-500 py-20">
            <p className="text-lg">No challenges yet.</p>
            <p className="text-sm mt-2">
              Challenges appear when a new diary entry evolves an existing idea.
            </p>
          </div>
        )}

        {unresolved.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-400">
              Unresolved ({unresolved.length})
            </h2>
            {unresolved.map((c) => (
              <ChallengeCard key={c.id} challenge={c} />
            ))}
          </section>
        )}

        {resolved.length > 0 && (
          <section className="flex flex-col gap-3 mt-4">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Resolved ({resolved.length})
            </h2>
            {resolved.map((c) => (
              <ChallengeCard key={c.id} challenge={c} />
            ))}
          </section>
        )}
      </main>
    </div>
  )
}
