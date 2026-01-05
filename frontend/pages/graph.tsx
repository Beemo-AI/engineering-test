/**
 * Graph Visualization Page
 * 
 * TASK 3: DESIGN CHALLENGE
 * ========================
 * 
 * This page displays connected nodes representing "ideas" or "memories"
 * in a graph format using ReactFlow.
 * 
 * CURRENT STATE: Very basic, barebone UI with minimal styling.
 * YOUR TASK: Make it look polished, professional, and visually appealing.
 * 
 * EVALUATION CRITERIA:
 * - Visual appeal and modern design
 * - Appropriate use of colors, typography, spacing
 * - User experience considerations
 * - Code organization and documentation
 * 
 * ============================================================================
 * HOW TO STYLE REACTFLOW NODES AND EDGES
 * ============================================================================
 * 
 * 1. NODE STYLING:
 *    - Add 'style' prop directly to node data
 *    - Create custom node components using nodeTypes
 *    - Modify the defaultNodeStyle object below
 * 
 *    Example:
 *    const node = {
 *      id: '1',
 *      data: { label: 'My Node' },
 *      style: {
 *        background: '#yourColor',
 *        border: '2px solid #borderColor',
 *        borderRadius: 8,
 *        padding: 16,
 *        boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
 *      }
 *    }
 * 
 * 2. EDGE STYLING:
 *    - Add 'style' prop to edge objects
 *    - Use 'animated' prop for animated edges
 *    - Use 'type' prop for different edge types ('smoothstep', 'step', 'straight')
 * 
 *    Example:
 *    const edge = {
 *      id: 'e1-2',
 *      source: '1',
 *      target: '2',
 *      style: { stroke: '#yourColor', strokeWidth: 2 },
 *      animated: true,
 *    }
 * 
 * 3. GLOBAL REACTFLOW STYLING:
 *    - Wrap ReactFlow in a styled container
 *    - Use ReactFlow props like 'fitView', 'minZoom', 'maxZoom'
 *    - Import and customize ReactFlow CSS variables
 * 
 * 4. CUSTOM NODE TYPES:
 *    - Create a component: const CustomNode = ({ data }) => <div>...</div>
 *    - Register it: nodeTypes={{ customType: CustomNode }}
 *    - Use it: { type: 'customType', ... }
 * 
 * ============================================================================
 */

import { useCallback } from 'react'
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  BackgroundVariant,
} from 'reactflow'
import 'reactflow/dist/style.css'
import Link from 'next/link'

/**
 * SAMPLE DATA: Graph nodes representing connected ideas/memories
 * 
 * This simulates data from a "graph memory" system where concepts
 * are connected based on relationships.
 */
const initialNodes: Node[] = [
  // Central concept
  {
    id: '1',
    position: { x: 300, y: 200 },
    data: { label: 'Product Roadmap' },
    // TODO: Add styling here
  },
  // Connected concepts - First level
  {
    id: '2',
    position: { x: 100, y: 50 },
    data: { label: 'Q1 Features' },
  },
  {
    id: '3',
    position: { x: 500, y: 50 },
    data: { label: 'User Research' },
  },
  {
    id: '4',
    position: { x: 100, y: 350 },
    data: { label: 'Technical Debt' },
  },
  {
    id: '5',
    position: { x: 500, y: 350 },
    data: { label: 'Team Capacity' },
  },
  // Connected concepts - Second level
  {
    id: '6',
    position: { x: -100, y: 0 },
    data: { label: 'Search Improvements' },
  },
  {
    id: '7',
    position: { x: -100, y: 100 },
    data: { label: 'Performance' },
  },
  {
    id: '8',
    position: { x: 700, y: 0 },
    data: { label: 'Customer Interviews' },
  },
  {
    id: '9',
    position: { x: 700, y: 100 },
    data: { label: 'Analytics Data' },
  },
  {
    id: '10',
    position: { x: -100, y: 350 },
    data: { label: 'API Refactor' },
  },
  {
    id: '11',
    position: { x: 700, y: 350 },
    data: { label: 'Sprint Planning' },
  },
]

/**
 * EDGES: Connections between nodes
 * 
 * Each edge connects two nodes by their IDs.
 * Styling can be added to individual edges or globally.
 */
const initialEdges: Edge[] = [
  // Central connections
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e1-4', source: '1', target: '4' },
  { id: 'e1-5', source: '1', target: '5' },
  // Second level connections
  { id: 'e2-6', source: '2', target: '6' },
  { id: 'e2-7', source: '2', target: '7' },
  { id: 'e3-8', source: '3', target: '8' },
  { id: 'e3-9', source: '3', target: '9' },
  { id: 'e4-10', source: '4', target: '10' },
  { id: 'e5-11', source: '5', target: '11' },
  // Cross-connections (showing relationships)
  { id: 'e7-10', source: '7', target: '10' },
  { id: 'e9-11', source: '9', target: '11' },
]

/**
 * DEFAULT STYLES
 * 
 * Modify these objects to change the appearance of all nodes/edges.
 * Or add individual styles to specific nodes/edges above.
 */
const defaultNodeStyle = {
  // TODO: Improve these styles
  padding: 10,
  borderRadius: 3,
  border: '1px solid #ccc',
  background: 'white',
}

const defaultEdgeStyle = {
  // TODO: Improve these styles
  stroke: '#ccc',
  strokeWidth: 1,
}

export default function GraphPage() {
  // Apply default styles to all nodes
  const styledNodes = initialNodes.map(node => ({
    ...node,
    style: { ...defaultNodeStyle, ...node.style },
  }))

  // Apply default styles to all edges
  const styledEdges = initialEdges.map(edge => ({
    ...edge,
    style: { ...defaultEdgeStyle, ...edge.style },
  }))

  const [nodes, setNodes, onNodesChange] = useNodesState(styledNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(styledEdges)

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  )

  return (
    <div style={containerStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <Link href="/" style={backLinkStyle}>
          ← Back to Dashboard
        </Link>
        <h1 style={titleStyle}>Graph Memory Visualization</h1>
        <p style={subtitleStyle}>
          Task 3: Improve the design of this graph visualization
        </p>
      </div>

      {/* Graph Container */}
      <div style={graphContainerStyle}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          fitView
        >
          {/* Controls: zoom in, zoom out, fit view */}
          <Controls />
          
          {/* Background pattern */}
          <Background 
            variant={BackgroundVariant.Dots} 
            gap={20} 
            size={1} 
          />
        </ReactFlow>
      </div>

      {/* Instructions */}
      <div style={instructionsStyle}>
        <h3>Instructions</h3>
        <ul>
          <li>Drag nodes to reposition them</li>
          <li>Scroll to zoom in/out</li>
          <li>Use controls in bottom-left corner</li>
        </ul>
        <h3 style={{ marginTop: 16 }}>Your Task</h3>
        <p>
          Make this graph look polished and professional. Consider:
          colors, typography, spacing, shadows, animations, and overall UX.
        </p>
      </div>
    </div>
  )
}

/**
 * PAGE STYLES
 * 
 * These are basic container styles. You can modify these as well
 * to improve the overall page design.
 */
const containerStyle: React.CSSProperties = {
  height: '100vh',
  display: 'flex',
  flexDirection: 'column',
  background: '#f5f5f5',
}

const headerStyle: React.CSSProperties = {
  padding: '16px 24px',
  background: 'white',
  borderBottom: '1px solid #e0e0e0',
}

const backLinkStyle: React.CSSProperties = {
  color: '#1976d2',
  fontSize: 14,
}

const titleStyle: React.CSSProperties = {
  fontSize: 24,
  margin: '8px 0 4px',
}

const subtitleStyle: React.CSSProperties = {
  color: '#666',
  fontSize: 14,
}

const graphContainerStyle: React.CSSProperties = {
  flex: 1,
  background: 'white',
}

const instructionsStyle: React.CSSProperties = {
  padding: 16,
  background: 'white',
  borderTop: '1px solid #e0e0e0',
  fontSize: 14,
}
