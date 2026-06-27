# Grey — Diary to Mindmap

A React + Vite app that extracts structured insights from diary entries and visualises how your thinking evolves as an interactive mindmap.

## Quick start

```bash
cp .env.example .env
# Set VITE_ANTHROPIC_API_KEY in .env
npm install
npm run dev
```

Open http://localhost:5173.

## Build / typecheck

```bash
npm run build      # tsc + vite build (must pass before shipping)
npm run typecheck  # tsc --noEmit (no emit, faster CI check)
```

## Architecture

| Layer | Tech |
|-------|------|
| UI framework | React 18 + Vite 6 + TypeScript strict mode |
| Mindmap canvas | ReactFlow 11 |
| Local DB | Dexie.js v4 (IndexedDB) via `dexie-react-hooks` live queries |
| Claude API | `@anthropic-ai/sdk` — called directly from browser |
| Routing | React Router v6 |
| Styling | Tailwind CSS v3 |

## Key files

```
src/
  db.ts                 Dexie schema (entries, insights, challenges)
  types.ts              Shared TypeScript types
  api/claude.ts         extractInsights() + compareIdeas() API calls
  components/
    Mindmap.tsx         React Flow canvas; rebuilds on every Dexie live query update
    AddEntryPanel.tsx   Modal: paste diary text → calls Claude → writes to IndexedDB
    ChallengeCard.tsx   Card UI for one challenge; inline resolve
    ChallengesPage.tsx  /challenges route: lists all challenge cards
  hooks/
    useInsights.ts      useLiveQuery wrappers for insights table
    useChallenges.ts    useLiveQuery wrappers for challenges table
```

## Data flow

1. User pastes diary text in **AddEntryPanel** and clicks Process.
2. `extractInsights()` sends text to `claude-sonnet-4-6`; returns `{ category, topic, ideaText }[]`. The results are then deduplicated by normalised topic so a single entry yields at most one insight per topic.
3. For each deduped insight, check IndexedDB for an existing insight with the same topic (case-insensitive), comparing against the **most recently created** match (highest `id`).
   - **No match** → insert new insight row.
   - **Match** → call `compareIdeas()` with old + new text.
     - `same` → skip.
     - `evolved` | `different` → insert new insight row **and** a challenge row linking old/new.
4. Writes are atomic per entry: the entry row is added only after Claude succeeds, and if any step fails partway through, every insight/challenge/entry row created during processing is rolled back so nothing is left orphaned.
5. Mindmap live-queries Dexie and re-renders whenever data changes.

## Sharp edges

- **API key in browser**: `VITE_ANTHROPIC_API_KEY` is exposed to the browser. This is intentional (no backend). Treat the key as a low-trust personal key and do not share deployments publicly.
- **Topic matching is exact (normalised)**: Two diary entries must produce the exact same topic string (case-insensitive) for the comparison logic to fire. Claude is prompted to use concise 3–6 word topic labels; slight wording differences across entries will create new insights rather than challenges.
- **Mindmap layout is deterministic but not persistent**: Node positions are recalculated from scratch (radial layout) on every data update. Manually dragged positions and the current pan/zoom are kept in refs and reapplied across the remount that a data update triggers, but neither survives a page reload.
- **No pagination on large insight sets**: ReactFlow renders all nodes in the DOM. Very large mindmaps (hundreds of topics) may feel sluggish.
- **Dexie boolean fields aren't indexable**: IndexedDB cannot index boolean values, so `challenges.resolved` (a real `boolean`) can never be queried via `.where('resolved')`. `useChallenges.ts` filters for unresolved challenges in JS (`.filter(c => !c.resolved)`) instead of using the index.
