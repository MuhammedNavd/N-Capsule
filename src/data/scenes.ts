import type { Scene, SceneId } from '../types';
import { EDGES, NODES } from './topology';

/**
 * Diagram scenes. Every lesson renders one of these; steps activate edges and
 * focus nodes inside their scene. `path` is the original request lifecycle and
 * is also the simulator's topology.
 *
 * Geometry rules (enforced by scripts/verify-diagrams.ts): nodes never overlap,
 * edges never cross a third node, labels fit their node, every active path is
 * connected.
 */

export const SCENES: Record<SceneId, Scene> = {
  path: { id: 'path', label: 'Request path', nodes: NODES, edges: EDGES },

  pool: {
    id: 'pool',
    label: 'Server pool',
    zones: [{ id: 'app', label: 'App tier', nodes: ['sA', 'sB', 'sC'], tone: 'green' }],
    nodes: [
      { id: 'browser', x: 24, y: 182, w: 172, h: 84, label: 'Browser', sub: '500k users', tone: 'blue' },
      { id: 'lb', x: 238, y: 182, w: 152, h: 84, label: 'Load balancer', sub: 'round robin', tone: 'amber' },
      { id: 'sA', x: 470, y: 44, w: 158, h: 76, label: 'Server A', sub: 'app · 1 of 3', tone: 'green' },
      { id: 'sB', x: 470, y: 182, w: 158, h: 76, label: 'Server B', sub: 'app · 1 of 3', tone: 'green' },
      { id: 'sC', x: 470, y: 320, w: 158, h: 76, label: 'Server C', sub: 'app · 1 of 3', tone: 'green' },
      { id: 'db', x: 708, y: 182, w: 150, h: 84, label: 'Database', sub: 'primary', tone: 'red' },
    ],
    edges: [
      { from: 'browser', to: 'lb', bow: -8 },
      { from: 'lb', to: 'browser', bow: 10 },
      { from: 'lb', to: 'sA', bow: 0 },
      { from: 'lb', to: 'sB', bow: 0 },
      { from: 'lb', to: 'sC', bow: 0 },
      { from: 'sA', to: 'db', bow: 0, context: true },
      { from: 'sB', to: 'db', bow: 0 },
      { from: 'sC', to: 'db', bow: 0, context: true },
      { from: 'db', to: 'sB', bow: 10 },
      { from: 'sB', to: 'lb', bow: 8, context: true },
    ],
  },

  sessions: {
    id: 'sessions',
    label: 'Stateless pool',
    zones: [
      { id: 'compute', label: 'Compute tier', nodes: ['sA', 'sB'], tone: 'green' },
      { id: 'state', label: 'Stateful tier', nodes: ['sessions', 'db'], tone: 'violet' },
    ],
    nodes: [
      { id: 'browser', x: 24, y: 182, w: 166, h: 80, label: 'Browser', sub: 'session cookie', tone: 'blue' },
      { id: 'lb', x: 218, y: 182, w: 150, h: 80, label: 'Load balancer', sub: 'any server', tone: 'amber' },
      { id: 'sA', x: 410, y: 56, w: 154, h: 80, label: 'Server A', sub: 'no local state', tone: 'green' },
      { id: 'sB', x: 410, y: 300, w: 154, h: 80, label: 'Server B', sub: 'no local state', tone: 'green' },
      { id: 'sessions', x: 604, y: 56, w: 160, h: 80, label: 'Session store', sub: 'redis', tone: 'violet' },
      { id: 'db', x: 604, y: 300, w: 160, h: 80, label: 'Database', sub: 'users · orders', tone: 'red' },
    ],
    edges: [
      { from: 'browser', to: 'lb', bow: -8 },
      { from: 'lb', to: 'browser', bow: 10, context: true },
      { from: 'lb', to: 'sA', bow: 0 },
      { from: 'lb', to: 'sB', bow: 0 },
      { from: 'sA', to: 'sessions', bow: 0 },
      { from: 'sessions', to: 'sA', bow: 10 },
      { from: 'sB', to: 'sessions', bow: 0, context: true },
      { from: 'sessions', to: 'sB', bow: 10, context: true },
      { from: 'sA', to: 'db', bow: 0, context: true },
      { from: 'sB', to: 'db', bow: 0 },
    ],
  },

  cache: {
    id: 'cache',
    label: 'Cache path',
    zones: [{ id: 'origin', label: 'Origin', nodes: ['app', 'db'], tone: 'green' }],
    nodes: [
      { id: 'browser', x: 24, y: 180, w: 170, h: 84, label: 'Browser', sub: 'repeat visitors', tone: 'blue' },
      { id: 'edge', x: 236, y: 180, w: 156, h: 84, label: 'CDN edge', sub: 'ttl 60 s', tone: 'teal' },
      { id: 'cache', x: 430, y: 58, w: 150, h: 76, label: 'Cache', sub: 'redis · 95% hits', tone: 'violet' },
      { id: 'app', x: 430, y: 252, w: 150, h: 76, label: 'App server', sub: 'origin', tone: 'green' },
      { id: 'db', x: 640, y: 252, w: 150, h: 76, label: 'Database', sub: 'postgres', tone: 'red' },
    ],
    edges: [
      { from: 'browser', to: 'edge', bow: -8 },
      { from: 'edge', to: 'browser', bow: 10 },
      { from: 'edge', to: 'cache', bow: -6 },
      { from: 'cache', to: 'edge', bow: 8 },
      { from: 'edge', to: 'app', bow: 0 },
      { from: 'app', to: 'edge', bow: 10 },
      { from: 'app', to: 'db', bow: 0 },
      { from: 'db', to: 'app', bow: 10, context: true },
      { from: 'app', to: 'cache', bow: 0 },
      { from: 'cache', to: 'app', bow: 10 },
    ],
  },

  replicas: {
    id: 'replicas',
    label: 'Replicated database',
    zones: [{ id: 'followers', label: 'Read replicas', nodes: ['f1', 'reports', 'f2'], tone: 'violet' }],
    nodes: [
      { id: 'browser', x: 24, y: 182, w: 166, h: 80, label: 'Browser', sub: 'reads + writes', tone: 'blue' },
      { id: 'app', x: 218, y: 182, w: 150, h: 80, label: 'App server', sub: 'routing', tone: 'green' },
      { id: 'leader', x: 412, y: 182, w: 150, h: 80, label: 'Leader', sub: 'writes', tone: 'red' },
      { id: 'f1', x: 632, y: 50, w: 164, h: 80, label: 'Follower', sub: 'product reads', tone: 'violet' },
      { id: 'reports', x: 632, y: 182, w: 164, h: 80, label: 'Follower', sub: 'analytics', tone: 'violet' },
      { id: 'f2', x: 632, y: 314, w: 164, h: 80, label: 'Follower', sub: 'standby', tone: 'violet' },
    ],
    edges: [
      { from: 'browser', to: 'app', bow: -8 },
      { from: 'app', to: 'browser', bow: 10, context: true },
      { from: 'app', to: 'leader', bow: -6 },
      { from: 'leader', to: 'app', bow: 8 },
      { from: 'leader', to: 'f1', bow: 0 },
      { from: 'leader', to: 'reports', bow: 0, context: true },
      { from: 'leader', to: 'f2', bow: 0 },
      { from: 'f1', to: 'app', bow: 80 },
      { from: 'reports', to: 'app', bow: 80, context: true },
    ],
  },

  shards: {
    id: 'shards',
    label: 'Sharded data',
    zones: [{ id: 'shards', label: 'Shard set', nodes: ['sA', 'sB', 'sC', 'sD'], tone: 'green' }],
    nodes: [
      { id: 'browser', x: 24, y: 182, w: 166, h: 80, label: 'Browser', sub: 'lookup by key', tone: 'blue' },
      { id: 'router', x: 218, y: 182, w: 152, h: 80, label: 'Shard router', sub: 'hash(key) % 4', tone: 'amber' },
      { id: 'sA', x: 470, y: 32, w: 156, h: 76, label: 'Shard A', sub: '0 – 25 M ids', tone: 'green' },
      { id: 'sB', x: 470, y: 132, w: 156, h: 76, label: 'Shard B', sub: '25 – 50 M ids', tone: 'green' },
      { id: 'sC', x: 470, y: 232, w: 156, h: 76, label: 'Shard C', sub: '50 – 75 M ids', tone: 'green' },
      { id: 'sD', x: 470, y: 332, w: 156, h: 76, label: 'Shard D', sub: '75 M +', tone: 'green' },
    ],
    edges: [
      { from: 'browser', to: 'router', bow: -8 },
      { from: 'router', to: 'browser', bow: 10, context: true },
      { from: 'router', to: 'sA', bow: 0 },
      { from: 'router', to: 'sB', bow: 0 },
      { from: 'router', to: 'sC', bow: 0 },
      { from: 'router', to: 'sD', bow: 0 },
    ],
  },

  ring: {
    id: 'ring',
    label: 'Consistent hash ring',
    nodes: [
      { id: 'browser', x: 24, y: 186, w: 166, h: 80, label: 'Browser', sub: 'cache clients', tone: 'blue' },
      { id: 'ring', x: 388, y: 180, w: 204, h: 84, label: 'Hash ring', sub: '0 → 2³²', tone: 'amber' },
      { id: 'nA', x: 326, y: 40, w: 142, h: 70, label: 'Node A', sub: '0 – 90°', tone: 'green' },
      { id: 'nB', x: 650, y: 108, w: 142, h: 70, label: 'Node B', sub: '90 – 180°', tone: 'green' },
      { id: 'nC', x: 650, y: 302, w: 142, h: 70, label: 'Node C', sub: '180 – 270°', tone: 'green' },
      { id: 'nD', x: 326, y: 340, w: 142, h: 70, label: 'Node D', sub: '270 – 360°', tone: 'green' },
    ],
    edges: [
      { from: 'browser', to: 'ring', bow: -8 },
      { from: 'ring', to: 'browser', bow: 10 },
      { from: 'ring', to: 'nA', bow: 0 },
      { from: 'ring', to: 'nB', bow: 0 },
      { from: 'ring', to: 'nC', bow: 0 },
      { from: 'ring', to: 'nD', bow: 0 },
    ],
  },

  cluster: {
    id: 'cluster',
    label: 'Consensus cluster',
    zones: [{ id: 'quorum', label: 'Consensus group', nodes: ['leader', 'fA', 'fB', 'fC'], tone: 'violet' }],
    nodes: [
      { id: 'client', x: 24, y: 182, w: 158, h: 80, label: 'Client', sub: 'write request', tone: 'blue' },
      { id: 'app', x: 208, y: 182, w: 148, h: 80, label: 'App server', sub: 'proposes', tone: 'green' },
      { id: 'leader', x: 396, y: 182, w: 148, h: 80, label: 'Node A', sub: 'leader · term 7', tone: 'red' },
      { id: 'fA', x: 590, y: 44, w: 150, h: 76, label: 'Node B', sub: 'follower', tone: 'violet' },
      { id: 'fB', x: 590, y: 182, w: 150, h: 76, label: 'Node C', sub: 'follower', tone: 'violet' },
      { id: 'fC', x: 590, y: 318, w: 150, h: 76, label: 'Node D', sub: 'follower', tone: 'violet' },
    ],
    edges: [
      { from: 'client', to: 'app', bow: -8, context: true },
      { from: 'app', to: 'client', bow: 10, context: true },
      { from: 'app', to: 'leader', bow: 0 },
      { from: 'leader', to: 'app', bow: 10 },
      { from: 'leader', to: 'fA', bow: 0 },
      { from: 'leader', to: 'fB', bow: 0 },
      { from: 'leader', to: 'fC', bow: 0 },
      { from: 'fA', to: 'leader', bow: 12 },
      { from: 'fB', to: 'leader', bow: 12, context: true },
    ],
  },

  queue: {
    id: 'queue',
    label: 'Work queue',
    zones: [{ id: 'workers', label: 'Worker pool', nodes: ['w1', 'w2'], tone: 'green' }],
    nodes: [
      { id: 'producer', x: 24, y: 180, w: 166, h: 84, label: 'Producer', sub: 'api server', tone: 'blue' },
      { id: 'queue', x: 236, y: 180, w: 152, h: 84, label: 'Queue', sub: 'jobs · at-least-once', tone: 'amber' },
      { id: 'w1', x: 438, y: 62, w: 150, h: 80, label: 'Worker 1', sub: '8 in flight', tone: 'green' },
      { id: 'w2', x: 438, y: 300, w: 150, h: 80, label: 'Worker 2', sub: '8 in flight', tone: 'green' },
      { id: 'store', x: 646, y: 180, w: 152, h: 84, label: 'Store', sub: 'postgres', tone: 'red' },
      { id: 'dlq', x: 236, y: 330, w: 152, h: 76, label: 'Dead letters', sub: 'poison jobs', tone: 'red' },
    ],
    edges: [
      { from: 'producer', to: 'queue', bow: -8 },
      { from: 'queue', to: 'producer', bow: 10, context: true },
      { from: 'queue', to: 'w1', bow: 0 },
      { from: 'queue', to: 'w2', bow: 0 },
      { from: 'w1', to: 'store', bow: 0 },
      { from: 'w2', to: 'store', bow: 0 },
      { from: 'queue', to: 'dlq', bow: 0 },
    ],
  },

  media: {
    id: 'media',
    label: 'Media storage',
    zones: [{ id: 'storage', label: 'Storage layer', nodes: ['store', 'db'], tone: 'violet' }],
    nodes: [
      { id: 'cdn', x: 24, y: 40, w: 166, h: 80, label: 'CDN', sub: 'image variants', tone: 'teal' },
      { id: 'browser', x: 24, y: 180, w: 166, h: 84, label: 'Browser', sub: 'uploads + views', tone: 'blue' },
      { id: 'api', x: 236, y: 180, w: 150, h: 84, label: 'API', sub: 'signed URLs', tone: 'green' },
      { id: 'store', x: 430, y: 58, w: 160, h: 80, label: 'Object store', sub: 's3 · 4 TB', tone: 'violet' },
      { id: 'db', x: 430, y: 300, w: 150, h: 76, label: 'Metadata DB', sub: 'owner · size', tone: 'red' },
    ],
    edges: [
      { from: 'browser', to: 'cdn', bow: -8 },
      { from: 'cdn', to: 'browser', bow: 10 },
      { from: 'browser', to: 'api', bow: -6 },
      { from: 'api', to: 'browser', bow: 8, context: true },
      { from: 'api', to: 'store', bow: 0 },
      { from: 'store', to: 'api', bow: 10 },
      { from: 'api', to: 'db', bow: 0 },
      { from: 'db', to: 'api', bow: 10, context: true },
      { from: 'store', to: 'cdn', bow: 0, context: true },
    ],
  },

  security: {
    id: 'security',
    label: 'Auth path',
    zones: [{ id: 'trusted', label: 'Trusted services', nodes: ['auth', 'kms'], tone: 'violet' }],
    nodes: [
      { id: 'browser', x: 24, y: 180, w: 166, h: 84, label: 'Browser', sub: 'session cookie', tone: 'blue' },
      { id: 'gateway', x: 230, y: 180, w: 154, h: 84, label: 'API gateway', sub: 'TLS · checks JWT', tone: 'amber' },
      { id: 'auth', x: 430, y: 56, w: 152, h: 80, label: 'Auth service', sub: 'tokens · MFA', tone: 'violet' },
      { id: 'service', x: 430, y: 300, w: 152, h: 80, label: 'Resource service', sub: 'orders', tone: 'green' },
      { id: 'db', x: 642, y: 300, w: 152, h: 80, label: 'Database', sub: 'users · orders', tone: 'red' },
      { id: 'kms', x: 642, y: 56, w: 152, h: 80, label: 'Key service', sub: 'KMS · rotate', tone: 'amber' },
    ],
    edges: [
      { from: 'browser', to: 'gateway', bow: -8 },
      { from: 'gateway', to: 'browser', bow: 10 },
      { from: 'gateway', to: 'auth', bow: 0 },
      { from: 'auth', to: 'gateway', bow: 10 },
      { from: 'gateway', to: 'service', bow: 0 },
      { from: 'service', to: 'gateway', bow: 10 },
      { from: 'service', to: 'db', bow: 0 },
      { from: 'db', to: 'service', bow: 10 },
      { from: 'gateway', to: 'kms', bow: 26 },
      { from: 'service', to: 'kms', bow: 0 },
      { from: 'kms', to: 'service', bow: 12 },
    ],
  },

  services: {
    id: 'services',
    label: 'Service map',
    zones: [{ id: 'svcs', label: 'Service tier', nodes: ['svcA', 'svcB'], tone: 'green' }],
    nodes: [
      { id: 'client', x: 24, y: 180, w: 160, h: 84, label: 'Client', sub: 'web + mobile', tone: 'blue' },
      { id: 'gateway', x: 216, y: 180, w: 152, h: 84, label: 'Gateway', sub: 'route · auth', tone: 'amber' },
      { id: 'svcA', x: 410, y: 56, w: 154, h: 80, label: 'Orders', sub: 'service', tone: 'green' },
      { id: 'svcB', x: 410, y: 300, w: 154, h: 80, label: 'Users', sub: 'service', tone: 'green' },
      { id: 'registry', x: 604, y: 56, w: 160, h: 80, label: 'Registry', sub: 'healthy instances', tone: 'violet' },
      { id: 'db', x: 604, y: 300, w: 160, h: 80, label: 'Orders DB', sub: 'owned data', tone: 'red' },
    ],
    edges: [
      { from: 'client', to: 'gateway', bow: -8 },
      { from: 'gateway', to: 'client', bow: 10 },
      { from: 'gateway', to: 'svcA', bow: 0 },
      { from: 'svcA', to: 'gateway', bow: 10 },
      { from: 'gateway', to: 'svcB', bow: 0 },
      { from: 'svcB', to: 'gateway', bow: 10, context: true },
      { from: 'svcA', to: 'db', bow: 0 },
      { from: 'db', to: 'svcA', bow: 10 },
      { from: 'svcA', to: 'registry', bow: 0 },
    ],
  },

  deploy: {
    id: 'deploy',
    label: 'Deployment',
    zones: [{ id: 'envs', label: 'Environments', nodes: ['blue', 'green'], tone: 'green' }],
    nodes: [
      { id: 'users', x: 24, y: 180, w: 160, h: 84, label: 'Users', sub: 'live traffic', tone: 'blue' },
      { id: 'lb', x: 216, y: 180, w: 152, h: 84, label: 'Load balancer', sub: 'weighted split', tone: 'amber' },
      { id: 'blue', x: 410, y: 56, w: 154, h: 80, label: 'Blue', sub: 'v41 · stable', tone: 'green' },
      { id: 'green', x: 410, y: 300, w: 154, h: 80, label: 'Green', sub: 'v42 · canary', tone: 'violet' },
      { id: 'ci', x: 604, y: 180, w: 160, h: 84, label: 'CI pipeline', sub: 'build · test · ship', tone: 'teal' },
    ],
    edges: [
      { from: 'users', to: 'lb', bow: -8 },
      { from: 'lb', to: 'users', bow: 10, context: true },
      { from: 'lb', to: 'blue', bow: 0 },
      { from: 'lb', to: 'green', bow: 0 },
      { from: 'blue', to: 'lb', bow: 12, context: true },
      { from: 'green', to: 'lb', bow: 12, context: true },
      { from: 'ci', to: 'blue', bow: 0 },
      { from: 'ci', to: 'green', bow: 0 },
    ],
  },

  shortener: {
    id: 'shortener',
    label: 'URL shortener',
    nodes: [
      { id: 'client', x: 24, y: 180, w: 166, h: 84, label: 'Browser', sub: 'click a short link', tone: 'blue' },
      { id: 'edge', x: 236, y: 180, w: 150, h: 84, label: 'Edge cache', sub: '301 · 95% hits', tone: 'teal' },
      { id: 'api', x: 420, y: 180, w: 150, h: 84, label: 'Redirect API', sub: 'read path', tone: 'green' },
      { id: 'ids', x: 610, y: 56, w: 160, h: 80, label: 'ID service', sub: 'snowflake', tone: 'violet' },
      { id: 'kv', x: 610, y: 300, w: 160, h: 80, label: 'KV store', sub: 'code → URL', tone: 'red' },
    ],
    edges: [
      { from: 'client', to: 'edge', bow: -8 },
      { from: 'edge', to: 'client', bow: 10 },
      { from: 'edge', to: 'api', bow: 0 },
      { from: 'api', to: 'edge', bow: 10, context: true },
      { from: 'api', to: 'ids', bow: 0 },
      { from: 'ids', to: 'api', bow: 10 },
      { from: 'api', to: 'kv', bow: 0 },
      { from: 'kv', to: 'api', bow: 10 },
    ],
  },

  feed: {
    id: 'feed',
    label: 'News feed',
    nodes: [
      { id: 'client', x: 24, y: 180, w: 166, h: 84, label: 'Client', sub: 'feed scroll', tone: 'blue' },
      { id: 'api', x: 218, y: 180, w: 150, h: 84, label: 'Feed API', sub: 'read · write', tone: 'green' },
      { id: 'cache', x: 410, y: 58, w: 154, h: 80, label: 'Timeline cache', sub: 'precomputed', tone: 'violet' },
      { id: 'db', x: 410, y: 300, w: 154, h: 80, label: 'Posts DB', sub: 'source of truth', tone: 'red' },
      { id: 'fanout', x: 610, y: 180, w: 156, h: 84, label: 'Fan-out', sub: 'workers', tone: 'amber' },
    ],
    edges: [
      { from: 'client', to: 'api', bow: -8 },
      { from: 'api', to: 'client', bow: 10 },
      { from: 'api', to: 'cache', bow: 0 },
      { from: 'cache', to: 'api', bow: 12 },
      { from: 'api', to: 'db', bow: 0 },
      { from: 'db', to: 'api', bow: 12 },
      { from: 'api', to: 'fanout', bow: 0 },
      { from: 'fanout', to: 'cache', bow: 0 },
      { from: 'fanout', to: 'db', bow: 0 },
    ],
  },

  chat: {
    id: 'chat',
    label: 'Chat system',
    nodes: [
      { id: 'clients', x: 24, y: 84, w: 166, h: 80, label: 'Clients', sub: '20M sockets', tone: 'blue' },
      { id: 'ws', x: 236, y: 180, w: 152, h: 84, label: 'WS gateway', sub: 'sticky sockets', tone: 'amber' },
      { id: 'chat', x: 420, y: 180, w: 152, h: 84, label: 'Chat service', sub: 'ordering', tone: 'green' },
      { id: 'store', x: 610, y: 56, w: 160, h: 80, label: 'Message store', sub: 'append-only', tone: 'violet' },
      { id: 'presence', x: 610, y: 300, w: 160, h: 80, label: 'Presence', sub: 'redis', tone: 'red' },
    ],
    edges: [
      { from: 'clients', to: 'ws', bow: -8 },
      { from: 'ws', to: 'clients', bow: 10 },
      { from: 'ws', to: 'chat', bow: 0 },
      { from: 'chat', to: 'ws', bow: 10 },
      { from: 'chat', to: 'store', bow: 0 },
      { from: 'store', to: 'chat', bow: 10 },
      { from: 'chat', to: 'presence', bow: 0 },
      { from: 'presence', to: 'chat', bow: 10 },
    ],
  },

  pipeline: {
    id: 'pipeline',
    label: 'Data pipeline',
    zones: [{ id: 'streaming', label: 'Streaming layer', nodes: ['ingest', 'stream'], tone: 'amber' }],
    nodes: [
      { id: 'source', x: 24, y: 180, w: 170, h: 84, label: 'Events', sub: '2B / day', tone: 'blue' },
      { id: 'ingest', x: 238, y: 180, w: 150, h: 84, label: 'Ingest', sub: 'kafka', tone: 'amber' },
      { id: 'stream', x: 424, y: 180, w: 154, h: 84, label: 'Stream processor', sub: 'windows', tone: 'green' },
      { id: 'warehouse', x: 618, y: 56, w: 156, h: 80, label: 'Warehouse', sub: 'columnar', tone: 'violet' },
      { id: 'dashboard', x: 618, y: 300, w: 156, h: 80, label: 'Dashboard', sub: 'p95 · 5 min', tone: 'red' },
    ],
    edges: [
      { from: 'source', to: 'ingest', bow: 0 },
      { from: 'ingest', to: 'stream', bow: 0 },
      { from: 'stream', to: 'warehouse', bow: 0 },
      { from: 'stream', to: 'dashboard', bow: 0 },
      { from: 'warehouse', to: 'dashboard', bow: 0, context: true },
    ],
  },
};

export const SCENE_IDS = Object.keys(SCENES) as SceneId[];
