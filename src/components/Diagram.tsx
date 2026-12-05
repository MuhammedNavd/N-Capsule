import { useMemo } from 'react';
import { SCENES } from '../data/scenes';
import { edgeKey } from '../data/topology';
import type { SceneId, TopoEdge, TopoNode } from '../types';

type Point = { x: number; y: number };
type Geo = { p0: Point; c: Point; p1: Point; nx: number; ny: number };

function anchor(n: TopoNode, tx: number, ty: number): Point {
  const cx = n.x + n.w / 2;
  const cy = n.y + n.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  const sx = dx === 0 ? Infinity : n.w / 2 / Math.abs(dx);
  const sy = dy === 0 ? Infinity : n.h / 2 / Math.abs(dy);
  const s = Math.min(sx, sy);
  return { x: cx + dx * s, y: cy + dy * s };
}

function geometry(e: TopoEdge, byId: Record<string, TopoNode>): Geo {
  const a = byId[e.from];
  const b = byId[e.to];
  const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  const bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const dx = bc.x - ac.x;
  const dy = bc.y - ac.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const c0 = { x: (ac.x + bc.x) / 2 + nx * e.bow, y: (ac.y + bc.y) / 2 + ny * e.bow };
  const p0 = anchor(a, c0.x, c0.y);
  const p1 = anchor(b, c0.x, c0.y);
  const c = { x: (p0.x + p1.x) / 2 + nx * e.bow, y: (p0.y + p1.y) / 2 + ny * e.bow };
  return { p0, c, p1, nx, ny };
}

function pointAt(g: Geo, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * g.p0.x + 2 * u * t * g.c.x + t * t * g.p1.x,
    y: u * u * g.p0.y + 2 * u * t * g.c.y + t * t * g.p1.y,
  };
}

const TONE: Record<string, string> = {
  blue: 'var(--tone-blue)',
  violet: 'var(--tone-violet)',
  amber: 'var(--tone-amber)',
  green: 'var(--tone-green)',
  red: 'var(--tone-red)',
  teal: 'var(--tone-teal)',
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export type DiagramProps = {
  active: string[];
  focus?: string[];
  progress: number;
  running: boolean;
  subtitles?: Record<string, string>;
  compact?: boolean;
  scene?: SceneId;
};

export function Diagram({ active, focus, progress, running, subtitles, compact, scene = 'path' }: DiagramProps) {
  const sc = SCENES[scene] ?? SCENES.path;

  const { byId, geo, view } = useMemo(() => {
    const ids: Record<string, TopoNode> = Object.fromEntries(sc.nodes.map((n) => [n.id, n]));
    return {
      byId: ids,
      geo: Object.fromEntries(sc.edges.map((e) => [edgeKey(e), geometry(e, ids)])) as Record<string, Geo>,
      view: {
        w: Math.max(980, ...sc.nodes.map((n) => n.x + n.w + 20)),
        h: Math.max(440, ...sc.nodes.map((n) => n.y + n.h + 20)),
      },
    };
  }, [sc]);

  const activeSet = useMemo(() => new Set(active), [active]);
  const focusSet = useMemo(() => new Set(focus && focus.length ? focus : sc.nodes.map((n) => n.id)), [focus, sc]);
  // A packet never travels through a dimmed node: path endpoints are lit even
  // when the step focuses a different layer (e.g. concurrency highlights only
  // the server while the request still crosses browser → transport).
  const pathSet = useMemo(() => {
    const ids = new Set<string>();
    for (const key of active) {
      const [from, to] = key.split('>');
      if (from) ids.add(from);
      if (to) ids.add(to);
    }
    return ids;
  }, [active]);

  return (
    <svg
      className={`diagram${running ? ' is-running' : ''}`}
      viewBox={`0 0 ${view.w} ${view.h}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`${sc.label} diagram`}
    >
      <defs>
        <pattern id="nc-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="var(--grid-line)" strokeWidth="1" />
        </pattern>
        <marker id="nc-arrow" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M1 1 L11 6 L1 11 z" fill="var(--hair-strong)" />
        </marker>
        <marker id="nc-arrow-hot" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M1 1 L11 6 L1 11 z" fill="var(--accent)" />
        </marker>
      </defs>

      <rect x="0" y="0" width={view.w} height={view.h} fill="url(#nc-grid)" />

      <g className="edges">
        {sc.edges.map((e) => {
          const key = edgeKey(e);
          const g = geo[key];
          const on = activeSet.has(key);
          return (
            <path
              key={key}
              d={`M ${g.p0.x} ${g.p0.y} Q ${g.c.x} ${g.c.y} ${g.p1.x} ${g.p1.y}`}
              fill="none"
              stroke={on ? 'var(--accent)' : 'var(--hair-strong)'}
              strokeWidth={on ? 2.6 : 1.5}
              strokeDasharray={on ? undefined : e.dashed ? '2 7' : '4 7'}
              markerEnd={on ? 'url(#nc-arrow-hot)' : 'url(#nc-arrow)'}
              opacity={on ? 1 : 0.55}
            />
          );
        })}
      </g>

      <g className="packets">
        {active.map((key, ei) => {
          const g = geo[key];
          if (!g) return null;
          return [0, 1, 2].map((lane) => {
            const offset = ei * 0.1 + lane * 0.22;
            const raw = clamp01((progress * 1.55 - offset) / 0.5);
            if (progress <= 0.001 || raw <= 0.001 || raw >= 0.999) return null;
            const p = pointAt(g, raw);
            const laneOffset = (lane - 1) * 7;
            return (
              <g key={`${key}-${lane}`} opacity={0.95}>
                <circle cx={p.x + g.nx * laneOffset} cy={p.y + g.ny * laneOffset} r="7.5" fill="var(--accent)" opacity="0.18" />
                <circle cx={p.x + g.nx * laneOffset} cy={p.y + g.ny * laneOffset} r="3.6" fill="var(--accent)" stroke="var(--node-fill)" strokeWidth="1.4" />
              </g>
            );
          });
        })}
      </g>

      <g className="nodes">
        {sc.nodes.map((n) => {
          const on = focusSet.has(n.id);
          const onPath = pathSet.has(n.id);
          const lit = on || onPath;
          const isTarget = onPath;
          const cx = n.x + n.w / 2;
          const cy = n.y + n.h / 2;
          const sub = subtitles?.[n.id] ?? n.sub;
          return (
            <g key={n.id} className={`node${lit ? ' is-focus' : ' is-dim'}${on && isTarget ? ' is-hit' : ''}`}>
              {active.length === 0 && on && (
                <rect
                  className="node-ring"
                  x={n.x - 7}
                  y={n.y - 7}
                  width={n.w + 14}
                  height={n.h + 14}
                  rx={18}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                  strokeDasharray="5 7"
                />
              )}
              {on && isTarget && (
                <rect
                  className="node-halo"
                  x={n.x - 7}
                  y={n.y - 7}
                  width={n.w + 14}
                  height={n.h + 14}
                  rx={18}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
              )}
              <rect x={n.x + 3} y={n.y + 5} width={n.w} height={n.h} rx={14} fill="var(--node-shadow)" />
              <rect
                x={n.x}
                y={n.y}
                width={n.w}
                height={n.h}
                rx={14}
                fill="var(--node-fill)"
                stroke={lit ? 'var(--accent)' : 'var(--stroke)'}
                strokeWidth={lit ? 2.4 : 2}
              />
              <circle cx={n.x + 17} cy={n.y + 17} r={4.5} fill={TONE[n.tone]} stroke="var(--stroke)" strokeWidth="1.4" />
              <text
                x={cx}
                y={cy - 4}
                textAnchor="middle"
                fontFamily="var(--mono)"
                fontSize={compact ? 12.5 : 13.5}
                fontWeight="700"
                fill="var(--text)"
                letterSpacing="0.02em"
              >
                {n.label}
              </text>
              <text
                x={cx}
                y={cy + 15}
                textAnchor="middle"
                fontFamily="var(--mono)"
                fontSize="10"
                fill="var(--muted)"
                letterSpacing="0.03em"
              >
                {sub}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
