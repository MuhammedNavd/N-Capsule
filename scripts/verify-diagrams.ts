/**
 * Verifies every lesson diagram against its scene topology.
 * Run with:  bun scripts/verify-diagrams.ts [--verbose]
 *
 * Checks references, highlight coverage, connectivity, text fit and the actual
 * quadratic-Bezier geometry each scene renders.
 */
import { MODULES } from '../src/data/lessons';
import { SCENES, SCENE_IDS } from '../src/data/scenes';
import { edgeKey } from '../src/data/topology';
import type { SceneId, TopoEdge, TopoNode } from '../src/types';

const verbose = process.argv.includes('--verbose');
const VIEW = { w: 980, h: 440 };

const EXPECTED = [
  'request-lifecycle', 'latency-throughput', 'napkin-math',
  'vertical-horizontal', 'load-balancing', 'stateless', 'caching', 'cdn',
  'sql-nosql', 'indexes', 'storage-engines', 'replication', 'sharding', 'consistent-hashing',
  'unique-ids', 'cap', 'consensus', 'transactions', 'files',
  'apis', 'queues', 'pubsub', 'realtime',
  'redundancy', 'rate-limiting', 'timeouts-retries', 'observability',
  'microservices', 'service-discovery', 'sagas', 'batch-stream',
  'authentication', 'authorization', 'encryption',
  'testing', 'cicd',
  'hld-lld', 'design-url-shortener', 'design-news-feed', 'design-chat',
];

const problems: string[] = [];
const notes: string[] = [];
const fail = (where: string, msg: string) => problems.push(`${where} — ${msg}`);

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

const pointAt = (g: Geo, t: number): Point => {
  const u = 1 - t;
  return {
    x: u * u * g.p0.x + 2 * u * t * g.c.x + t * t * g.p1.x,
    y: u * u * g.p0.y + 2 * u * t * g.c.y + t * t * g.p1.y,
  };
};

const inside = (p: Point, n: TopoNode, pad = 0) =>
  p.x > n.x + pad && p.x < n.x + n.w - pad && p.y > n.y + pad && p.y < n.y + n.h - pad;

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const sample = (g: Geo, n = 64) => Array.from({ length: n + 1 }, (_, i) => pointAt(g, i / n));
const segmentsCross = (a1: Point, a2: Point, b1: Point, b2: Point) => {
  const d = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = d(b1, b2, a1);
  const d2 = d(b1, b2, a2);
  const d3 = d(a1, a2, b1);
  const d4 = d(a1, a2, b2);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
};

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */
const sceneGeo: Record<string, Record<string, Geo>> = {};
const sceneClearance: Record<string, number> = {};

for (const sceneId of SCENE_IDS) {
  const scene = SCENES[sceneId];
  const at = `scene ${sceneId}`;
  const byId: Record<string, TopoNode> = {};
  for (const n of scene.nodes) {
    if (byId[n.id]) fail(at, `duplicate node ${n.id}`);
    byId[n.id] = n;
  }

  for (const n of scene.nodes) {
    if (n.x < 0 || n.y < 0 || n.x + n.w > VIEW.w || n.y + n.h > VIEW.h) {
      fail(at, `node ${n.id} outside the ${VIEW.w}×${VIEW.h} viewBox`);
    }
    if (n.y + n.h / 2 + 15 > n.y + n.h - 8) fail(at, `node ${n.id} has no room for its sub-label`);

    // JetBrains Mono advance ≈ 0.6em; 0.62 leaves headroom.
    const labelW = n.label.length * 13.5 * 0.62;
    const subW = n.sub.length * 10 * 0.62;
    if (labelW > n.w - 14) fail(at, `node ${n.id} label "${n.label}" is ${labelW.toFixed(0)}px in ${n.w}px`);
    if (subW > n.w - 12) fail(at, `node ${n.id} sub "${n.sub}" is ${subW.toFixed(0)}px in ${n.w}px`);

    for (const m of scene.nodes) {
      if (m.id <= n.id) continue;
      const overlap = n.x < m.x + m.w && m.x < n.x + n.w && n.y < m.y + m.h && m.y < n.y + n.h;
      if (overlap) fail(at, `${n.id} overlaps ${m.id}`);
    }
  }

  const geo: Record<string, Geo> = {};
  const seen = new Set<string>();
  for (const e of scene.edges) {
    const key = edgeKey(e);
    if (seen.has(key)) fail(at, `duplicate edge ${key}`);
    seen.add(key);
    const a = byId[e.from];
    const b = byId[e.to];
    if (!a || !b) {
      fail(at, `edge ${key} references a missing node`);
      continue;
    }
    const g = geometry(e, byId);
    geo[key] = g;
    if (dist(g.p0, g.p1) < 8) fail(at, `edge ${key} has coincident anchors`);

    const onBoundary = (p: Point, n: TopoNode) => {
      const dx = Math.abs(p.x - (n.x + n.w / 2));
      const dy = Math.abs(p.y - (n.y + n.h / 2));
      const ex = Math.abs(dx - n.w / 2) < 0.02;
      const ey = Math.abs(dy - n.h / 2) < 0.02;
      return (ex || ey) && dx <= n.w / 2 + 0.02 && dy <= n.h / 2 + 0.02;
    };
    if (!onBoundary(g.p0, a)) fail(at, `edge ${key} start anchor is not on ${a.id}`);
    if (!onBoundary(g.p1, b)) fail(at, `edge ${key} end anchor is not on ${b.id}`);

    let stopped = false;
    for (let s = 1; s < 100 && !stopped; s++) {
      const p = pointAt(g, s / 100);
      if (p.x < -1 || p.x > VIEW.w + 1 || p.y < -1 || p.y > VIEW.h + 1) {
        fail(at, `edge ${key} leaves the viewBox`);
        break;
      }
      for (const n of scene.nodes) {
        if (n.id === e.from || n.id === e.to) continue;
        if (inside(p, n)) {
          fail(at, `edge ${key} crosses node ${n.id}`);
          stopped = true;
          break;
        }
      }
      if (!stopped && s > 2 && s < 98 && (inside(p, a, 1) || inside(p, b, 1))) {
        fail(at, `edge ${key} re-enters ${inside(p, a, 1) ? a.id : b.id}`);
        break;
      }
    }

    for (const n of scene.nodes) {
      if (n.id === e.from || n.id === e.to) continue;
      let best = Infinity;
      for (let s = 0; s <= 200; s++) {
        const p = pointAt(g, s / 200);
        const dx = Math.max(n.x - p.x, 0, p.x - (n.x + n.w));
        const dy = Math.max(n.y - p.y, 0, p.y - (n.y + n.h));
        best = Math.min(best, Math.hypot(dx, dy));
      }
      sceneClearance[sceneId] = Math.min(sceneClearance[sceneId] ?? Infinity, best);
    }
  }

  for (let i = 0; i < scene.edges.length; i++) {
    for (let j = i + 1; j < scene.edges.length; j++) {
      const a = scene.edges[i];
      const b = scene.edges[j];
      if (!((a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from))) continue;
      const pa = sample(geo[edgeKey(a)]);
      const pb = sample(geo[edgeKey(b)]);
      let crossed = false;
      for (let x = 0; x < pa.length - 1 && !crossed; x++) {
        for (let y = 0; y < pb.length - 1; y++) {
          if (segmentsCross(pa[x], pa[x + 1], pb[y], pb[y + 1])) {
            crossed = true;
            break;
          }
        }
      }
      if (crossed) fail(at, `${edgeKey(a)} and ${edgeKey(b)} cross each other`);
    }
  }

  sceneGeo[sceneId] = geo;
}

/* ------------------------------------------------------------------ */
/* Lessons                                                             */
/* ------------------------------------------------------------------ */
const usedSceneEdges: Record<string, Set<string>> = {};
const usedSceneNodes: Record<string, Set<string>> = {};
for (const id of SCENE_IDS) {
  usedSceneEdges[id] = new Set();
  usedSceneNodes[id] = new Set();
}
const lessonIds = new Set<string>();
let stepCount = 0;
let edgeTotal = 0;
let emptyLessons = 0;

for (const mod of MODULES) {
  for (const lesson of mod.lessons) {
    const where = `${lesson.num} ${lesson.title}`;
    if (lessonIds.has(lesson.id)) fail(where, `duplicate lesson id ${lesson.id}`);
    lessonIds.add(lesson.id);

    const sceneId = lesson.scene as SceneId;
    const scene = SCENES[sceneId];
    if (!scene) {
      fail(where, `unknown scene "${lesson.scene}"`);
      continue;
    }
    if (!lesson.blurb) fail(where, 'missing blurb');
    if (!lesson.steps.length) {
      emptyLessons++;
      notes.push(`${where} — no steps yet`);
      continue;
    }
    if (new Set(lesson.steps.map((s) => s.id)).size !== lesson.steps.length) fail(where, 'duplicate step ids');
    if (lesson.steps.length < 4) notes.push(`${where} — only ${lesson.steps.length} steps`);

    lesson.steps.forEach((step, i) => {
      stepCount++;
      edgeTotal += step.edges.length;
      const at = `${where} › ${String(i + 1).padStart(2, '0')} ${step.short}`;
      if (new Set(step.focus).size !== step.focus.length) fail(at, 'duplicate focus nodes');
      if (new Set(step.edges).size !== step.edges.length) fail(at, 'duplicate edges');
      if (step.points.length !== 3) fail(at, `${step.points.length} bullets, expected 3`);
      if (step.metrics.length !== 3) fail(at, `${step.metrics.length} metrics, expected 3`);
      if (!/^\d+ (ms|s|min|h)$/.test(step.clock)) fail(at, `clock "${step.clock}" is not a duration`);

      for (const id of step.focus) {
        if (!scene.nodes.some((n) => n.id === id)) fail(at, `focus node "${id}" is not in scene ${sceneId}`);
        else usedSceneNodes[sceneId].add(id);
      }

      const graph = new Map<string, Set<string>>();
      for (const key of step.edges) {
        const e = scene.edges.find((x) => edgeKey(x) === key);
        if (!e) {
          fail(at, `edge "${key}" is not in scene ${sceneId}`);
          continue;
        }
        usedSceneEdges[sceneId].add(key);
        if (!graph.has(e.from)) graph.set(e.from, new Set());
        if (!graph.has(e.to)) graph.set(e.to, new Set());
        graph.get(e.from)!.add(e.to);
        graph.get(e.to)!.add(e.from);
      }

      if (step.edges.length === 0) notes.push(`${at} — no packet path (focus ring pulse)`);
      if (
        step.edges.length > 0 &&
        !step.edges.some((key) => {
          const e = scene.edges.find((x) => edgeKey(x) === key);
          return e && (step.focus.includes(e.from) || step.focus.includes(e.to));
        })
      ) {
        fail(at, 'no active edge touches a focused node');
      }

      let components = 0;
      const seen = new Set<string>();
      for (const node of graph.keys()) {
        if (seen.has(node)) continue;
        components++;
        const stack = [node];
        seen.add(node);
        while (stack.length) {
          const cur = stack.pop()!;
          for (const next of graph.get(cur) ?? []) {
            if (!seen.has(next)) {
              seen.add(next);
              stack.push(next);
            }
          }
        }
      }
      if (components > 1) fail(at, `active edges form ${components} disconnected pieces`);

      if (i === lesson.steps.length - 1 && step.edges.length === 0) fail(at, 'final step has no active edges');

      if (verbose) console.log(`${at.padEnd(45)} scene=${sceneId} focus[${step.focus.join(',')}] edges[${step.edges.join(' ') || '—'}]`);
    });
  }
}

/* ------------------------------------------------------------------ */
/* Curriculum + coverage                                               */
/* ------------------------------------------------------------------ */
const missing = EXPECTED.filter((id) => !lessonIds.has(id));
const extra = [...lessonIds].filter((id) => !EXPECTED.includes(id));
if (missing.length) fail('curriculum', `missing lessons: ${missing.join(', ')}`);
if (extra.length) fail('curriculum', `unexpected lessons: ${extra.join(', ')}`);
if (lessonIds.size !== 40) fail('curriculum', `${lessonIds.size} lessons, expected 40`);

for (const sceneId of SCENE_IDS) {
  const scene = SCENES[sceneId];
  for (const e of scene.edges) {
    const key = edgeKey(e);
    const used = usedSceneEdges[sceneId].has(key);
    if (!used && !e.context) fail(`scene ${sceneId}`, `edge ${key} is never active and is not marked context`);
    if (used && e.context) fail(`scene ${sceneId}`, `context edge ${key} is animated by a step`);
  }
  for (const n of scene.nodes) {
    if (!usedSceneNodes[sceneId].has(n.id)) notes.push(`scene ${sceneId} — node ${n.id} is never focused`);
  }
}

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */
console.log('N-Capsule diagram verification');
console.log(`${SCENE_IDS.length} scenes · ${MODULES.length} modules · ${lessonIds.size} lessons · ${stepCount} steps`);
console.log(`${edgeTotal} active edges across steps (avg ${(edgeTotal / Math.max(stepCount, 1)).toFixed(1)})`);
console.log('');
console.log('scene                 nodes edges  clearance');
for (const id of SCENE_IDS) {
  const s = SCENES[id];
  const clear = sceneClearance[id];
  console.log(
    `${id.padEnd(21)} ${String(s.nodes.length).padStart(5)} ${String(s.edges.length).padStart(5)}  ${clear === undefined ? '   —' : `${clear.toFixed(1)}px`}`,
  );
}
console.log('');

if (notes.length) {
  console.log(`${notes.length} note(s):`);
  for (const n of notes) console.log(`  · ${n}`);
  console.log('');
}

if (problems.length) {
  console.log(`${problems.length} ERROR(S):`);
  for (const p of problems) console.log(`  ✗ ${p}`);
  process.exit(1);
}

console.log(`✓ ${lessonIds.size} lessons, every diagram reference, node and label fits`);
