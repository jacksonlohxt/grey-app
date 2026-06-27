import { useCallback, useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useViewport,
  type Node,
  type Edge,
  type NodeMouseHandler,
  type NodeDragHandler,
  type Viewport,
  type XYPosition,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { useInsightsByCategory } from '../hooks/useInsights'
import type { Insight } from '../types'

const CATEGORY_COLORS: Record<string, string> = {
  Ideology: '#6366f1',
  Ideas: '#f59e0b',
  Worldview: '#10b981',
  Relationships: '#ec4899',
  'Work & Projects': '#3b82f6',
  Emotions: '#ef4444',
  Habits: '#8b5cf6',
  Observations: '#14b8a6',
}

function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? '#6b7280'
}

function buildGraph(insightsByCategory: Record<string, Insight[]>): {
  nodes: Node[]
  edges: Edge[]
} {
  const nodes: Node[] = []
  const edges: Edge[] = []

  nodes.push({
    id: 'root',
    data: { label: 'My Mind' },
    position: { x: 0, y: 0 },
    style: {
      background: '#1f2937',
      color: '#f9fafb',
      border: '2px solid #4b5563',
      borderRadius: '50%',
      width: 100,
      height: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontWeight: 700,
      fontSize: 14,
    },
  })

  const categories = Object.keys(insightsByCategory)
  const catCount = categories.length
  const catRadius = 280

  categories.forEach((category, catIndex) => {
    const catAngle = (catIndex / catCount) * 2 * Math.PI - Math.PI / 2
    const catX = Math.cos(catAngle) * catRadius
    const catY = Math.sin(catAngle) * catRadius
    const color = getCategoryColor(category)
    const catId = `cat-${catIndex}`

    nodes.push({
      id: catId,
      data: { label: category },
      position: { x: catX, y: catY },
      style: {
        background: color,
        color: '#fff',
        border: 'none',
        borderRadius: 12,
        padding: '8px 14px',
        fontWeight: 600,
        fontSize: 13,
        minWidth: 120,
        textAlign: 'center',
      },
    })

    edges.push({
      id: `root-${catId}`,
      source: 'root',
      target: catId,
      style: { stroke: color, strokeWidth: 2 },
    })

    const insights = insightsByCategory[category]
    const topicRadius = 200
    insights.forEach((insight, topicIndex) => {
      const topicAngle = catAngle + ((topicIndex - (insights.length - 1) / 2) * Math.PI) / 6
      const topicX = catX + Math.cos(topicAngle) * topicRadius
      const topicY = catY + Math.sin(topicAngle) * topicRadius
      const topicId = `topic-${insight.id}`
      const previewText = insight.ideaText.split(' ').slice(0, 8).join(' ') + '…'

      nodes.push({
        id: topicId,
        data: {
          label: (
            <div>
              <div style={{ fontWeight: 600, fontSize: 12 }}>{insight.topic}</div>
              <div style={{ fontSize: 10, opacity: 0.75, marginTop: 2 }}>{previewText}</div>
            </div>
          ),
          insight,
        },
        position: { x: topicX, y: topicY },
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: `2px solid ${color}`,
          borderRadius: 8,
          padding: '6px 10px',
          minWidth: 140,
          maxWidth: 180,
          fontSize: 11,
        },
      })

      edges.push({
        id: `${catId}-${topicId}`,
        source: catId,
        target: topicId,
        style: { stroke: color, strokeWidth: 1.5, opacity: 0.7 },
      })
    })
  })

  return { nodes, edges }
}

function ViewportSync({
  viewportRef,
  enabled,
}: {
  viewportRef: MutableRefObject<Viewport | null>
  enabled: boolean
}) {
  const viewport = useViewport()
  useEffect(() => {
    if (enabled) viewportRef.current = viewport
  }, [viewport, viewportRef, enabled])
  return null
}

interface MindmapProps {
  onSelectInsight: (insight: Insight) => void
}

export function Mindmap({ onSelectInsight }: MindmapProps) {
  const insightsByCategory = useInsightsByCategory()
  const draggedPositionsRef = useRef(new Map<string, XYPosition>())
  const viewportRef = useRef<Viewport | null>(null)

  const { nodes: derivedNodes, edges: derivedEdges } = useMemo(() => {
    const graph = buildGraph(insightsByCategory)
    for (const node of graph.nodes) {
      const draggedPosition = draggedPositionsRef.current.get(node.id)
      if (draggedPosition) node.position = draggedPosition
    }
    return graph
  }, [insightsByCategory])

  // Remount ReactFlow whenever the node set changes so nodes are freshly
  // measured; avoids the "visibility: hidden" stall that occurs when nodes
  // are injected into an already-mounted instance via setNodes(). Viewport
  // and manually dragged node positions are captured in refs and restored
  // on remount so pan/zoom/drag state survives data updates. Viewport is
  // tracked via useViewport() (ViewportSync) rather than onMoveEnd so that
  // Controls-button zoom/fit-view changes are captured too, not just
  // pane-drag/wheel gestures.
  const graphKey = derivedNodes.map((n) => n.id).join(',')
  const hasContent = derivedNodes.length > 1

  const handleNodeClick: NodeMouseHandler = useCallback(
    (_event, node) => {
      if (node.data?.insight) {
        onSelectInsight(node.data.insight as Insight)
      }
    },
    [onSelectInsight],
  )

  const handleNodeDragStop: NodeDragHandler = useCallback((_event, node) => {
    draggedPositionsRef.current.set(node.id, node.position)
  }, [])

  return (
    <div className="w-full h-full">
      <ReactFlow
        key={graphKey}
        defaultNodes={derivedNodes}
        defaultEdges={derivedEdges}
        defaultViewport={viewportRef.current ?? undefined}
        fitView={viewportRef.current === null}
        fitViewOptions={{ padding: 0.2 }}
        onNodeClick={handleNodeClick}
        onNodeDragStop={handleNodeDragStop}
        minZoom={0.3}
        maxZoom={2}
      >
        <Background color="#374151" gap={24} />
        <Controls />
        <MiniMap nodeColor={(n) => (n.style?.background as string) ?? '#374151'} />
        <ViewportSync viewportRef={viewportRef} enabled={hasContent} />
      </ReactFlow>
    </div>
  )
}
