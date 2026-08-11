import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type SimulationNodeDatum,
  type SimulationLinkDatum,
} from 'd3-force';
import { resolveFolderColor } from '@/lib/morandi-tag-colors';
import type { NotebookGraphEdge, NotebookGraphNode } from '@/types/api';

interface GraphSimNode extends SimulationNodeDatum {
  id: string;
  title: string;
  isPinned: boolean;
  inDegree: number;
  folderColor: string;
  snippet: string;
  radius: number;
}

interface GraphSimLink extends SimulationLinkDatum<GraphSimNode> {
  fromId: string;
  toId: string;
}

interface ViewTransform {
  x: number;
  y: number;
  k: number;
}

interface HoverTip {
  nodeId: string;
  title: string;
  snippet: string;
  clientX: number;
  clientY: number;
}

interface NotebookGraphCanvasProps {
  nodes: NotebookGraphNode[];
  edges: NotebookGraphEdge[];
  focusId?: string | null;
  onSelectNode: (id: string) => void;
}

const WIDTH = 960;
const HEIGHT = 640;
const MIN_RADIUS = 8;
const MAX_RADIUS = 28;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 3.5;
const DRAG_CLICK_THRESHOLD = 4;

export function NotebookGraphCanvas({
  nodes,
  edges,
  focusId = null,
  onSelectNode,
}: NotebookGraphCanvasProps): ReactElement {
  const [tick, setTick] = useState(0);
  const [transform, setTransform] = useState<ViewTransform>({ x: 0, y: 0, k: 1 });
  const [hoverTip, setHoverTip] = useState<HoverTip | null>(null);
  const simNodesRef = useRef<GraphSimNode[]>([]);
  const simLinksRef = useRef<GraphSimLink[]>([]);
  const transformRef = useRef(transform);
  const suppressClickRef = useRef(false);
  const dragRef = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
    moved: boolean;
    startX: number;
    startY: number;
  } | null>(null);
  const panRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);

  const inDegreeMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const node of nodes) {
      map.set(node.id, 0);
    }
    for (const edge of edges) {
      map.set(edge.toId, (map.get(edge.toId) ?? 0) + 1);
    }
    return map;
  }, [nodes, edges]);

  const maxInDegree = useMemo(() => {
    let max = 0;
    for (const value of inDegreeMap.values()) {
      if (value > max) {
        max = value;
      }
    }
    return max;
  }, [inDegreeMap]);

  useEffect(() => {
    const simNodes: GraphSimNode[] = nodes.map((node, index) => {
      const angle = (index / Math.max(nodes.length, 1)) * Math.PI * 2;
      const orbit = Math.min(WIDTH, HEIGHT) * 0.28;
      const inDegree = inDegreeMap.get(node.id) ?? 0;
      return {
        id: node.id,
        title: node.title,
        isPinned: node.isPinned,
        inDegree,
        folderColor: resolveFolderColor(node.folderColor),
        snippet: node.snippet,
        radius: calcRadius(inDegree, maxInDegree),
        x: WIDTH / 2 + Math.cos(angle) * orbit,
        y: HEIGHT / 2 + Math.sin(angle) * orbit,
      };
    });
    const nodeById = new Map(simNodes.map((node) => [node.id, node]));
    const simLinks: GraphSimLink[] = edges
      .filter((edge) => nodeById.has(edge.fromId) && nodeById.has(edge.toId))
      .map((edge) => ({
        fromId: edge.fromId,
        toId: edge.toId,
        source: edge.fromId,
        target: edge.toId,
      }));

    simNodesRef.current = simNodes;
    simLinksRef.current = simLinks;

    const simulation = forceSimulation(simNodes)
      .force(
        'link',
        forceLink<GraphSimNode, GraphSimLink>(simLinks)
          .id((node) => node.id)
          .distance(120)
          .strength(0.5),
      )
      .force('charge', forceManyBody().strength(-320))
      .force('center', forceCenter(WIDTH / 2, HEIGHT / 2))
      .force(
        'collide',
        forceCollide<GraphSimNode>().radius((node) => node.radius + 10),
      )
      .on('tick', () => {
        setTick((value) => value + 1);
      });

    return () => {
      simulation.stop();
    };
  }, [nodes, edges, inDegreeMap, maxInDegree]);

  const onNodeMouseDown = (
    event: ReactMouseEvent<SVGGElement>,
    node: GraphSimNode,
  ): void => {
    event.preventDefault();
    event.stopPropagation();
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) {
      return;
    }
    const point = clientToWorld(svg, event.clientX, event.clientY, transformRef.current);
    dragRef.current = {
      id: node.id,
      offsetX: (node.x ?? 0) - point.x,
      offsetY: (node.y ?? 0) - point.y,
      moved: false,
      startX: event.clientX,
      startY: event.clientY,
    };
    node.fx = node.x;
    node.fy = node.y;
  };

  const onCanvasMouseDown = (event: ReactMouseEvent<SVGSVGElement>): void => {
    if (event.button !== 0 || dragRef.current) {
      return;
    }
    panRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: transformRef.current.x,
      originY: transformRef.current.y,
    };
  };

  const onWheel = (event: ReactWheelEvent<SVGSVGElement>): void => {
    event.preventDefault();
    const svg = event.currentTarget;
    const pointer = clientToSvg(svg, event.clientX, event.clientY);
    const prev = transformRef.current;
    const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nextK = clamp(prev.k * factor, MIN_ZOOM, MAX_ZOOM);
    if (nextK === prev.k) {
      return;
    }
    const worldX = (pointer.x - prev.x) / prev.k;
    const worldY = (pointer.y - prev.y) / prev.k;
    setTransform({
      k: nextK,
      x: pointer.x - worldX * nextK,
      y: pointer.y - worldY * nextK,
    });
  };

  useEffect(() => {
    const onMove = (event: MouseEvent): void => {
      const drag = dragRef.current;
      if (drag) {
        const node = simNodesRef.current.find((item) => item.id === drag.id);
        const svg = document.getElementById(
          'notebook-graph-svg',
        ) as SVGSVGElement | null;
        if (!node || !svg) {
          return;
        }
        if (
          Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >
          DRAG_CLICK_THRESHOLD
        ) {
          drag.moved = true;
          setHoverTip(null);
        }
        const point = clientToWorld(svg, event.clientX, event.clientY, transformRef.current);
        node.fx = point.x + drag.offsetX;
        node.fy = point.y + drag.offsetY;
        setTick((value) => value + 1);
        return;
      }

      const pan = panRef.current;
      if (!pan) {
        return;
      }
      setTransform((prev) => ({
        ...prev,
        x: pan.originX + (event.clientX - pan.startX),
        y: pan.originY + (event.clientY - pan.startY),
      }));
    };

    const onUp = (): void => {
      const drag = dragRef.current;
      if (drag) {
        const node = simNodesRef.current.find((item) => item.id === drag.id);
        if (node) {
          node.fx = node.x;
          node.fy = node.y;
        }
        if (drag.moved) {
          suppressClickRef.current = true;
        }
        dragRef.current = null;
      }
      panRef.current = null;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  void tick;

  return (
    <div className="relative h-full w-full">
      <svg
        id="notebook-graph-svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-full w-full cursor-grab rounded-lg bg-slate-50 active:cursor-grabbing"
        role="img"
        aria-label="笔记双向链接图谱"
        onWheel={onWheel}
        onMouseDown={onCanvasMouseDown}
      >
        <defs>
          <marker
            id="notebook-graph-arrow"
            viewBox="0 0 10 10"
            refX="18"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
          </marker>
        </defs>
        <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.k})`}>
          {simLinksRef.current.map((link) => {
            const source = link.source as GraphSimNode;
            const target = link.target as GraphSimNode;
            return (
              <line
                key={`${link.fromId}-${link.toId}`}
                x1={source.x ?? 0}
                y1={source.y ?? 0}
                x2={target.x ?? 0}
                y2={target.y ?? 0}
                stroke="#cbd5e1"
                strokeWidth={1.5}
                markerEnd="url(#notebook-graph-arrow)"
              />
            );
          })}
          {simNodesRef.current.map((node) => {
            const focused = focusId === node.id;
            return (
              <g
                key={node.id}
                transform={`translate(${node.x ?? 0}, ${node.y ?? 0})`}
                className="cursor-pointer"
                onMouseDown={(event) => onNodeMouseDown(event, node)}
                onMouseEnter={(event) => {
                  if (dragRef.current) {
                    return;
                  }
                  setHoverTip({
                    nodeId: node.id,
                    title: node.title.trim() || '未命名',
                    snippet: node.snippet.trim() || '（暂无正文预览）',
                    clientX: event.clientX,
                    clientY: event.clientY,
                  });
                }}
                onMouseMove={(event) => {
                  setHoverTip((prev) =>
                    prev && prev.nodeId === node.id
                      ? { ...prev, clientX: event.clientX, clientY: event.clientY }
                      : prev,
                  );
                }}
                onMouseLeave={() => {
                  setHoverTip((prev) => (prev?.nodeId === node.id ? null : prev));
                }}
                onClick={(event) => {
                  event.stopPropagation();
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                  }
                  onSelectNode(node.id);
                }}
              >
                <circle
                  r={node.radius}
                  fill={node.folderColor}
                  stroke={focused ? '#1d4ed8' : node.isPinned ? '#d97706' : '#fff'}
                  strokeWidth={focused ? 3 : 2}
                />
                <text
                  y={node.radius + 14}
                  textAnchor="middle"
                  className="select-none fill-slate-700 text-[11px]"
                >
                  {truncateLabel(node.title, 12)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      {hoverTip ? (
        <div
          className="pointer-events-none fixed z-50 max-w-xs rounded-md bg-slate-900/95 px-3 py-2 shadow-lg"
          style={{ left: hoverTip.clientX + 12, top: hoverTip.clientY + 12 }}
        >
          <div className="mb-1 text-sm font-medium text-white">{hoverTip.title}</div>
          <div className="line-clamp-4 text-xs leading-5 text-slate-200">
            {hoverTip.snippet}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function calcRadius(inDegree: number, maxInDegree: number): number {
  if (maxInDegree <= 0) {
    return MIN_RADIUS + 2;
  }
  const ratio = Math.sqrt(inDegree / maxInDegree);
  return MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * ratio;
}

function truncateLabel(title: string, max: number): string {
  const trimmed = title.trim() || '未命名';
  if (trimmed.length <= max) {
    return trimmed;
  }
  return `${trimmed.slice(0, max)}…`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clientToSvg(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const matrix = svg.getScreenCTM();
  if (!matrix) {
    return { x: clientX, y: clientY };
  }
  const transformed = point.matrixTransform(matrix.inverse());
  return { x: transformed.x, y: transformed.y };
}

function clientToWorld(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
  transform: ViewTransform,
): { x: number; y: number } {
  const point = clientToSvg(svg, clientX, clientY);
  return {
    x: (point.x - transform.x) / transform.k,
    y: (point.y - transform.y) / transform.k,
  };
}
