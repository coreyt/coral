/**
 * CoralEditor - Main visual editor component
 *
 * Renders Graph-IR as an interactive diagram using React Flow.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type OnNodesChange,
  type OnEdgesChange,
  type OnSelectionChangeFunc,
  type NodeMouseHandler,
  BackgroundVariant,
} from '@xyflow/react';

import { SymbolNode } from '../components/SymbolNode.js';
import { SequenceDiagram, type SequenceSelection } from '../components/SequenceDiagram.js';
import { SpatialSceneArtworkDefs029, SpatialSceneEffectDefs0221, SpatialSceneMarkerDefs028 } from '../components/SpatialSceneSvg028.js';
import { CompatibilityEdge } from '../compatibility/CompatibilityEdge.js';
import { convertGraphToFlow, convertFlowToGraphNodes, convertFlowToGraphEdges } from './converter.js';
import {
  baseRenderStyle028,
  effectiveGraphNotationId028,
  embeddedFontCssFor,
  isSequenceRenderGraph,
  prepareSpatialScene028,
  resolveParrotfishSequenceTheme0215,
  stableSvgId,
  visualStyle028,
  type ParrotfishModelInput,
  type RenderStyle028,
  type RenderStyleInput0214,
  type ScenePartRecord028,
  type SequenceGraph,
} from '@coral-viz/render';
import type {
  GraphIR,
  GraphNode,
  GraphEdge,
  CoralNode,
  CoralEdge,
  EditorConfig,
  EditorCallbacks,
} from '../types.js';

export interface CoralEditorProps {
  /** Authoritative Graph-IR data to render; replacing it resets the interactive canvas state. */
  graph: GraphIR;
  /** Approved visual style used by the shared scene. */
  renderStyle028?: RenderStyle028;
  /** Edition 0.2.14+ render style, including `'anemone'` / `'ane'`. */
  renderStyle?: RenderStyleInput0214;
  /** Light or dark color theme for the shared scene. */
  theme?: 'light' | 'dark';
  /** Optional Parrotfish modeled presentation preset or model. */
  parrotfish?: ParrotfishModelInput;
  /** Editor configuration */
  config?: EditorConfig;
  /** Callbacks for editor events */
  callbacks?: EditorCallbacks;
  /** CSS class name for the container */
  className?: string;
  /** Inline styles for the container */
  style?: React.CSSProperties;
}

const edgeTypes = { compatibility: CompatibilityEdge };
const sceneNodeTypes = { symbol: SymbolNode };

const defaultConfig: EditorConfig = {
  draggable: true,
  connectable: false,
  selectable: true,
  zoomable: true,
  pannable: true,
  showMinimap: true,
  showControls: true,
  fitViewOnLoad: true,
};

const isParrotfishStyle0221 = (value: unknown): value is ParrotfishModelInput =>
  value === 'anemone' || value === 'ane' || value === 'monochrome' || value === 'parrotfish' || value === 'pf';

const CoralSequenceEditorContent: React.FC<CoralEditorProps> = ({
  graph,
  config: userConfig,
  renderStyle,
  renderStyle028 = 'lowfi',
  theme = 'light',
  parrotfish,
  callbacks,
  className,
  style,
}) => {
  const requested = renderStyle ?? renderStyle028;
  const baseStyle = baseRenderStyle028(requested);
  const [selected, setSelected] = useState<SequenceSelection | null>(null);
  const surfaceBg = parrotfish !== undefined
    ? resolveParrotfishSequenceTheme0215(parrotfish, theme).background
    : isParrotfishStyle0221(requested)
      ? resolveParrotfishSequenceTheme0215(requested, theme).background
      : visualStyle028(baseStyle, theme).paper;
  const handleSelect = useCallback((selection: SequenceSelection) => {
    if (userConfig?.selectable === false) return;
    setSelected(selection);
    if (selection.kind === 'participant') {
      callbacks?.onNodeSelect?.([selection.id]);
      callbacks?.onEdgeSelect?.([]);
    } else if (selection.kind === 'message') {
      callbacks?.onNodeSelect?.([]);
      callbacks?.onEdgeSelect?.([selection.id]);
    } else {
      callbacks?.onNodeSelect?.([]);
      callbacks?.onEdgeSelect?.([]);
    }
  }, [callbacks, userConfig?.selectable]);
  return (
    <div
      className={`coral-editor ${className || ''}`}
      style={{
        width: '100%',
        height: '100%',
        minHeight: '400px',
        background: surfaceBg,
        ...style,
      }}
    >
      <SequenceDiagram
        graph={graph as unknown as SequenceGraph}
        renderStyle028={baseStyle}
        renderStyle0214={requested}
        themeMode={theme}
        parrotfish={parrotfish}
        selected={selected}
        onSelect={handleSelect}
      />
    </div>
  );
};

/**
 * Main Coral Editor component
 */
export const CoralEditor: React.FC<CoralEditorProps> = (props) => {
  const previousGraph = useRef(props.graph);
  const revision = useRef(0);
  if (previousGraph.current !== props.graph) {
    previousGraph.current = props.graph;
    revision.current += 1;
  }
  if (isSequenceRenderGraph(props.graph as unknown as SequenceGraph)) {
    return <CoralSequenceEditorContent key={revision.current} {...props} />;
  }
  // A replacement graph must never be projected with the prior graph's Flow
  // state for a frame. Remounting this state owner is an atomic replacement.
  return <CoralEditorContent key={revision.current} {...props} />;
};

const CoralEditorContent: React.FC<CoralEditorProps> = ({
  graph,
  renderStyle028 = 'lowfi',
  renderStyle,
  theme = 'light',
  parrotfish,
  config: userConfig,
  callbacks,
  className,
  style,
}) => {
  const effectiveStyle = renderStyle ?? renderStyle028;
  const baseStyle = baseRenderStyle028(effectiveStyle);
  const config = useMemo(() => ({ ...defaultConfig, ...userConfig }), [userConfig]);

  // Convert Graph-IR to React Flow format
  const initialData = useMemo(() => convertGraphToFlow(graph), [graph]);

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState(initialData.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialData.edges);
  const markerNamespace028 = React.useId();
  const transientScene028 = nodes.some((node) => node.dragging === true);
  const movingNodeIds028 = useMemo(() => {
    const moving = new Set(nodes.filter((node) => node.dragging === true).map((node) => node.id));
    // A moving group carries child nodes although their local position stays fixed.
    for (let added = true; added;) {
      added = false;
      for (const node of nodes) {
        if (node.parentId && moving.has(node.parentId) && !moving.has(node.id)) {
          moving.add(node.id);
          added = true;
        }
      }
    }
    return moving;
  }, [nodes]);
  const settledScene028 = useRef<{
    graph: GraphIR;
    style: RenderStyle028;
    renderStyle: RenderStyleInput0214;
    theme: 'light' | 'dark';
    parrotfish: ParrotfishModelInput | undefined;
    result: { scene?: ReturnType<typeof prepareSpatialScene028>; error?: string };
  } | null>(null);
  const sceneResult = useMemo(() => {
    if (transientScene028 && settledScene028.current?.graph === graph &&
      settledScene028.current.style === baseStyle &&
      settledScene028.current.renderStyle === effectiveStyle &&
      settledScene028.current.theme === theme &&
      settledScene028.current.parrotfish === parrotfish &&
      settledScene028.current.result.scene) return settledScene028.current.result;
    try {
      const drawing = { ...graph,
        nodes: convertFlowToGraphNodes(nodes, graph.nodes),
        edges: convertFlowToGraphEdges(edges, graph.edges) };
      return {
        scene: prepareSpatialScene028(drawing, {
          style: baseStyle,
          renderStyle: effectiveStyle,
          theme,
          ...(parrotfish !== undefined ? { parrotfish } : {}),
        }),
      };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, [graph, nodes, edges, baseStyle, effectiveStyle, theme, parrotfish, transientScene028]);
  useEffect(() => {
    if (!transientScene028) settledScene028.current = {
      graph, style: baseStyle, renderStyle: effectiveStyle, theme, parrotfish, result: sceneResult,
    };
  }, [graph, baseStyle, effectiveStyle, theme, parrotfish, sceneResult, transientScene028]);
  const scene = sceneResult.scene;
  const ownedParts = useMemo(() => {
    const byOwner = new Map<string, readonly ScenePartRecord028[]>();
    for (const part of scene?.parts ?? []) {
      const key = `${part.owner.kind}:${part.owner.id}`;
      byOwner.set(key, [...(byOwner.get(key) ?? []), part]);
    }
    return byOwner;
  }, [scene]);
  const sceneOrigins = useMemo(() => new Map((scene?.nodes ?? []).map((node) => [
    node.node.id, { x: node.x + scene!.viewport.shiftX,
      y: node.y + scene!.viewport.shiftY,
      width: node.width, height: node.height },
  ])), [scene]);
  const renderNodes = useMemo(() => nodes.map((node) => ({ ...node,
    type: 'symbol', data: { ...node.data, markerNamespace028,
      notationId: effectiveGraphNotationId028(graph), renderStyle028: baseStyle, renderTheme028: theme,
      width: typeof node.style?.width === 'number' ? node.style.width : undefined,
      height: typeof node.style?.height === 'number' ? node.style.height : undefined,
      sceneParts028: ownedParts.get(`node:${node.id}`) ?? [],
      sceneOrigin028: sceneOrigins.get(node.id),
      scenePortContacts028: scene?.portContacts[node.id],
    },
  })), [nodes, graph, markerNamespace028, baseStyle, theme, ownedParts, sceneOrigins, scene]);
  const handleDeferredEdgeLabelSelect0221 = useCallback((edgeId: string, event: React.MouseEvent) => {
    if (config.selectable === false) return;
    const multi = event.shiftKey || event.metaKey || event.ctrlKey;
    setNodes((current) => multi ? current : current.map((n) => (n.selected ? { ...n, selected: false } : n)));
    setEdges((current) => current.map((e) => ({
      ...e,
      selected: e.id === edgeId ? (multi ? !e.selected : true) : multi ? Boolean(e.selected) : false,
    })));
  }, [config.selectable, setNodes, setEdges]);
  const renderEdges = useMemo(() => edges.map((edge) => ({ ...edge,
    data: { ...edge.data, markerNamespace028, renderStyle028: baseStyle, renderTheme028: theme,
      sceneTransient028: transientScene028 &&
        (movingNodeIds028.has(edge.source) || movingNodeIds028.has(edge.target)),
      sceneParts028: ownedParts.get(`edge:${edge.id}`) ?? [],
      sceneShift028: { x: scene?.viewport.shiftX ?? 0, y: scene?.viewport.shiftY ?? 0 },
      onEdgeLabelSelect0221: handleDeferredEdgeLabelSelect0221,
    } })), [edges, markerNamespace028, baseStyle, theme, transientScene028, movingNodeIds028,
      ownedParts, scene, handleDeferredEdgeLabelSelect0221]);
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
  const [selectedEdges, setSelectedEdges] = useState<string[]>([]);

  // Handle node changes and notify parent
  const handleNodesChange: OnNodesChange<CoralNode> = useCallback(
    (changes) => {
      onNodesChange(changes);

      // Notify parent of changes
      if (callbacks?.onNodesChange) {
        // Get updated nodes after change
        setNodes((currentNodes) => {
          callbacks.onNodesChange?.(currentNodes);
          return currentNodes;
        });
      }
    },
    [onNodesChange, callbacks, setNodes]
  );

  // Handle edge changes and notify parent
  const handleEdgesChange: OnEdgesChange<CoralEdge> = useCallback(
    (changes) => {
      onEdgesChange(changes);

      if (callbacks?.onEdgesChange) {
        setEdges((currentEdges) => {
          callbacks.onEdgesChange?.(currentEdges);
          return currentEdges;
        });
      }
    },
    [onEdgesChange, callbacks, setEdges]
  );

  // Handle selection changes
  const handleSelectionChange: OnSelectionChangeFunc = useCallback(
    ({ nodes: selectedNodeList, edges: selectedEdgeList }) => {
      const nodeIds = selectedNodeList.map((n) => n.id);
      const edgeIds = selectedEdgeList.map((e) => e.id);

      setSelectedNodes(nodeIds);
      setSelectedEdges(edgeIds);

      callbacks?.onNodeSelect?.(nodeIds);
      callbacks?.onEdgeSelect?.(edgeIds);
    },
    [callbacks]
  );

  // Handle node double click
  const handleNodeDoubleClick: NodeMouseHandler<CoralNode> = useCallback(
    (_event, node) => {
      callbacks?.onNodeDoubleClick?.(node.id);
    },
    [callbacks]
  );

  // Minimap node color based on type
  const getMinimapNodeColor = useCallback((node: CoralNode) => {
    switch (node.data.nodeType) {
      case 'service':
        return '#90caf9';
      case 'database':
        return '#ffb74d';
      case 'external_api':
        return '#f48fb1';
      case 'actor':
        return '#81c784';
      case 'module':
        return '#ce93d8';
      case 'group':
        return '#bdbdbd';
      default:
        return '#90caf9';
    }
  }, []);

  return (
    <div
      className={`coral-editor ${className || ''}`}
      style={{
        width: '100%',
        height: '100%',
        minHeight: '400px',
        ...style,
      }}
    >
      <ReactFlow
        nodes={renderNodes}
        edges={renderEdges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onSelectionChange={handleSelectionChange}
        onNodeDoubleClick={handleNodeDoubleClick}
        nodeTypes={sceneNodeTypes}
        edgeTypes={edgeTypes}
        nodesDraggable={config.draggable}
        nodesConnectable={config.connectable}
        elementsSelectable={config.selectable}
        zoomOnScroll={config.zoomable}
        panOnScroll={config.pannable}
        fitView={config.fitViewOnLoad}
        fitViewOptions={{ padding: 0.2 }}
        defaultEdgeOptions={{
          type: 'compatibility',
          animated: false,
        }}
        style={scene?.background0214 ? { background: scene.background0214 } : undefined}
      >
        {scene && <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
          <SpatialSceneEffectDefs0221 scene={scene}
            namespace={stableSvgId('coral-instance', markerNamespace028)} />
          <SpatialSceneMarkerDefs028 scene={scene}
            namespace={stableSvgId('coral-instance', markerNamespace028)} />
          <SpatialSceneArtworkDefs029 scene={scene}
            namespace={stableSvgId('coral-instance', markerNamespace028)} />
        </svg>}
        <Background
          variant={BackgroundVariant.Dots}
          gap={scene?.canvasPattern0216?.pitch ?? 20}
          size={1}
          {...(scene?.canvasPattern0216
            ? { color: scene.canvasPattern0216.color, style: { opacity: scene.canvasPattern0216.opacity } }
            : {})}
        />

        {config.showControls && <Controls />}

        {config.showMinimap && (
          <MiniMap
            nodeColor={getMinimapNodeColor}
            nodeStrokeWidth={3}
            zoomable
            pannable
          />
        )}
      </ReactFlow>
      {scene && <style data-coral-scene-fonts
        dangerouslySetInnerHTML={{ __html: embeddedFontCssFor(scene.fontFaces) }} />}
      {sceneResult.error && <div role="alert" data-coral-scene-error>{sceneResult.error}</div>}
    </div>
  );
};

/**
 * Hook to get Graph-IR from current editor state
 */
export function useGraphIR(
  nodes: CoralNode[],
  edges: CoralEdge[],
  originalGraph: GraphIR
): GraphIR {
  return useMemo(() => {
    const graphNodes = convertFlowToGraphNodes(nodes, originalGraph.nodes);
    const graphEdges = convertFlowToGraphEdges(edges, originalGraph.edges);

    return {
      ...originalGraph,
      nodes: graphNodes,
      edges: graphEdges,
    };
  }, [nodes, edges, originalGraph]);
}

export default CoralEditor;
