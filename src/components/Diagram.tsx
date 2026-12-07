import { useMemo } from 'react';
import { SCENES } from '../data/scenes';
import { iconOf } from '../data/diagramIcons';
import { edgeKey } from '../data/topology';
import type { IconKind, SceneId, Tone, TopoEdge, TopoNode } from '../types';
import { Icon } from './DiagramIcon';

type Point = { x: number; y: number };
type Geo = { p0: Point; c: Point; p1: Point; nx: number; ny: number };

type ZoneBox = { id: string; label: string; tone: Tone; x: number; y: number; w: number; h: number };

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

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * A component card: tinted plate, role icon in a tile, then name and detail.
 * The icon does the identifying (cylinder = database, chip = cache, rack =
 * server), so the diagram reads like a real architecture blueprint rather than
 * a grid of anonymous boxes.
 */
function Component({
  n,
  icon,
  size,
  tile,
  tileY,
  cx,
}: {
  n: TopoNode;
  icon: IconKind;
  size: number;
  tile: number;
  tileY: number;
  cx: number;
}) {
  const { x, y, w, h } = n;
  const tone = `var(--tone-${n.tone})`;
  return (
    <g>
      <rect x={x + 1.5} y={y + 4} width={w} height={h} rx={13} fill="var(--node-shadow)" opacity="0.11" />
      <rect x={x} y={y} width={w} height={h} rx={13} fill="var(--panel-2)" />
      <rect x={x} y={y} width={w} height={h} rx={13} fill={tone} opacity="0.13" />
      <rect x={x} y={y} width={w} height={h} rx={13} fill="none" stroke={tone} strokeWidth="1.7" />
      <rect
        x={cx - tile / 2}
        y={tileY}
        width={tile}
        height={tile}
        rx={8}
        fill={tone}
        fillOpacity="0.3"
        stroke={tone}
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      <g transform={`translate(${cx - size / 2} ${tileY + (tile - size) / 2})`} color="var(--text)">
        <Icon kind={icon} size={size} />
      </g>
    </g>
  );
}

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

  const { byId, geo, view, zones } = useMemo(() => {
    const ids: Record<string, TopoNode> = Object.fromEntries(sc.nodes.map((n) => [n.id, n]));
    const boxes: ZoneBox[] = [];
    for (const z of sc.zones ?? []) {
      const members = z.nodes.map((id) => ids[id]).filter((n): n is TopoNode => Boolean(n));
      if (!members.length) continue;
      const pad = 17;
      const x0 = Math.min(...members.map((n) => n.x)) - pad;
      const y0 = Math.min(...members.map((n) => n.y)) - pad;
      const x1 = Math.max(...members.map((n) => n.x + n.w)) + pad;
      const y1 = Math.max(...members.map((n) => n.y + n.h)) + pad;
      boxes.push({ id: z.id, label: z.label, tone: z.tone ?? members[0].tone, x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    }
    return {
      byId: ids,
      geo: Object.fromEntries(sc.edges.map((e) => [edgeKey(e), geometry(e, ids)])) as Record<string, Geo>,
      view: {
        w: Math.max(980, ...sc.nodes.map((n) => n.x + n.w + 20)),
        h: Math.max(440, ...sc.nodes.map((n) => n.y + n.h + 20)),
      },
      zones: boxes,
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
        <pattern id="nc-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="var(--grid-line)" strokeWidth="1" opacity="0.5" />
        </pattern>
        <pattern id="nc-grid-major" width="100" height="100" patternUnits="userSpaceOnUse">
          <path d="M100 0H0V100" fill="none" stroke="var(--grid-line)" strokeWidth="1.3" />
        </pattern>
        <marker id="nc-arrow" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M1 1 L11 6 L1 11 z" fill="var(--hair-strong)" />
        </marker>
        <marker id="nc-arrow-hot" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M1 1 L11 6 L1 11 z" fill="var(--accent)" />
        </marker>
      </defs>

      <rect x="0" y="0" width={view.w} height={view.h} fill="url(#nc-grid)" />
      <rect x="0" y="0" width={view.w} height={view.h} fill="url(#nc-grid-major)" />

      <g className="zones">
        {zones.map((z) => (
          <g key={z.id} className="zone">
            <rect
              x={z.x}
              y={z.y}
              width={z.w}
              height={z.h}
              rx={22}
              fill={`var(--tone-${z.tone})`}
              fillOpacity="0.07"
              stroke={`var(--tone-${z.tone})`}
              strokeOpacity="0.6"
              strokeWidth="1.5"
              strokeDasharray="8 7"
            />
            <rect
              x={z.x + 12}
              y={z.y - 9}
              width={z.label.length * 6.1 + 24}
              height={18}
              rx={9}
              fill="var(--panel-2)"
              stroke={`var(--tone-${z.tone})`}
              strokeOpacity="0.55"
              strokeWidth="1.2"
            />
            <text
              x={z.x + 24}
              y={z.y + 3.5}
              fontFamily="var(--mono)"
              fontSize="8.5"
              fontWeight="700"
              letterSpacing="0.16em"
              fill="var(--muted)"
            >
              {z.label.toUpperCase()}
            </text>
          </g>
        ))}
      </g>

      <g className="edges">
        {sc.edges.map((e) => {
          const key = edgeKey(e);
          const g = geo[key];
          const on = activeSet.has(key);
          const d = `M ${g.p0.x} ${g.p0.y} Q ${g.c.x} ${g.c.y} ${g.p1.x} ${g.p1.y}`;
          return (
            <g key={key}>
              {on && <path d={d} fill="none" stroke="var(--accent)" strokeWidth="8" opacity="0.13" strokeLinecap="round" />}
              <path
                d={d}
                fill="none"
                stroke={on ? 'var(--accent)' : 'var(--hair-strong)'}
                strokeWidth={on ? 2.6 : 1.5}
                strokeDasharray={on ? undefined : e.dashed ? '2 7' : '4 7'}
                markerEnd={on ? 'url(#nc-arrow-hot)' : 'url(#nc-arrow)'}
                opacity={on ? 1 : 0.55}
              />
              {on && (
                <path
                  className="edge-flow"
                  d={d}
                  fill="none"
                  stroke="var(--text)"
                  strokeWidth="2.4"
                  strokeDasharray="26 220"
                  strokeLinecap="round"
                  opacity="0.45"
                />
              )}
            </g>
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
            const laneOffset = (lane - 1) * 7;
            const p = pointAt(g, raw);
            const trail = [0.028, 0.055, 0.082].map((off) => pointAt(g, Math.max(0, raw - off)));
            return (
              <g key={`${key}-${lane}`}>
                {trail.map((q, ti) => (
                  <circle
                    key={ti}
                    cx={q.x + g.nx * laneOffset}
                    cy={q.y + g.ny * laneOffset}
                    r={3 - ti * 0.7}
                    fill="var(--accent)"
                    opacity={0.34 - ti * 0.09}
                  />
                ))}
                <circle cx={p.x + g.nx * laneOffset} cy={p.y + g.ny * laneOffset} r="7" fill="var(--accent)" opacity="0.18" />
                <circle
                  cx={p.x + g.nx * laneOffset}
                  cy={p.y + g.ny * laneOffset}
                  r="3.4"
                  fill="var(--accent)"
                  stroke="var(--paper)"
                  strokeWidth="1.2"
                />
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
          const sub = subtitles?.[n.id] ?? n.sub;
          const size = n.h >= 84 ? 28 : n.h >= 76 ? 24 : 21;
          const tile = size + 6;
          const tileY = n.y + 5;
          const labelY = n.y + n.h - (n.h >= 76 ? 26 : 24);
          const subY = n.y + n.h - 9;
          return (
            <g key={n.id} className={`node${lit ? ' is-focus' : ' is-dim'}${on && isTarget ? ' is-hit' : ''}`}>
              {active.length === 0 && on && (
                <rect
                  className="node-ring"
                  x={n.x - 6}
                  y={n.y - 6}
                  width={n.w + 12}
                  height={n.h + 12}
                  rx={17}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                  strokeDasharray="5 7"
                />
              )}
              {on && isTarget && (
                <rect
                  className="node-halo"
                  x={n.x - 6}
                  y={n.y - 6}
                  width={n.w + 12}
                  height={n.h + 12}
                  rx={17}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                />
              )}
              <Component n={n} icon={iconOf(n)} size={size} tile={tile} tileY={tileY} cx={cx} />
              <text
                x={cx}
                y={labelY}
                textAnchor="middle"
                fontFamily="var(--mono)"
                fontSize={compact ? 12 : 13}
                fontWeight="700"
                fill="var(--text)"
                letterSpacing="0.01em"
              >
                {n.label}
              </text>
              <text
                x={cx}
                y={subY}
                textAnchor="middle"
                fontFamily="var(--mono)"
                fontSize="9.6"
                fill="var(--text-2)"
                letterSpacing="0.02em"
                opacity="0.9"
              >
                {sub}
              </text>
            </g>
          );
        })}
      </g>

      <g className="frame" stroke="var(--hair-strong)" strokeWidth="1.6" fill="none" opacity="0.6">
        <path d="M 12 26 V 12 H 26" />
        <path d={`M ${view.w - 26} 12 H ${view.w - 12} V 26`} />
        <path d={`M 12 ${view.h - 26} V ${view.h - 12} H 26`} />
        <path d={`M ${view.w - 26} ${view.h - 12} H ${view.w - 12} V ${view.h - 26}`} />
      </g>
    </svg>
  );
}
