import type { TopoEdge, TopoNode } from '../types';

export const VIEW = { w: 980, h: 440 };

export const NODES: TopoNode[] = [
  { id: 'browser', x: 30, y: 174, w: 182, h: 88, label: 'Browser', sub: 'your machine', tone: 'blue' },
  { id: 'dns', x: 300, y: 28, w: 170, h: 80, label: 'DNS', sub: 'resolver · ttl 300s', tone: 'violet' },
  { id: 'transport', x: 300, y: 174, w: 170, h: 88, label: 'Transport', sub: 'tcp + tls 1.3', tone: 'amber' },
  { id: 'server', x: 566, y: 174, w: 190, h: 88, label: 'Web Server', sub: 'app tier · stateless', tone: 'green' },
  { id: 'db', x: 820, y: 174, w: 132, h: 88, label: 'Database', sub: 'postgres · btree', tone: 'red' },
  { id: 'edge', x: 300, y: 328, w: 170, h: 80, label: 'CDN edge', sub: '40 assets · http/2', tone: 'teal' },
];

export const EDGES: TopoEdge[] = [
  { from: 'browser', to: 'dns', bow: -16 },
  { from: 'dns', to: 'browser', bow: 20 },
  { from: 'browser', to: 'transport', bow: -12 },
  { from: 'transport', to: 'browser', bow: 14 },
  { from: 'transport', to: 'server', bow: -10 },
  { from: 'server', to: 'transport', bow: 12 },
  { from: 'server', to: 'db', bow: -10 },
  { from: 'db', to: 'server', bow: 12 },
  { from: 'server', to: 'edge', bow: 0, dashed: true },
  { from: 'browser', to: 'edge', bow: 24 },
  { from: 'edge', to: 'browser', bow: -6 },
];

export const edgeKey = (e: TopoEdge) => `${e.from}>${e.to}`;

export const ALL_EDGE_KEYS = EDGES.map(edgeKey);
export const ALL_NODE_IDS = NODES.map((n) => n.id);
