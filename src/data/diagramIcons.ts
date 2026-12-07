import type { IconKind, TopoNode } from '../types';

/**
 * The diagram speaks in real component symbols, the way a draw.io shape library
 * does: a database is a cylinder, a cache is a memory chip, a queue is a stack
 * of messages, a CDN is a globe. Rules are ordered most-specific first, so
 * "cache" wins over "store" and "gateway" wins over "service".
 */
const RULES: Array<[RegExp, IconKind]> = [
  [/\biot\b|sensor|thermostat|smart device|embedded|telemetry device/i, 'chip'],
  [/\bdns\b|resolver/i, 'search'],
  [/load balancer|balancer|fan-?out|shard router|\brouter\b/i, 'balancer'],
  [/hash ring|\bring\b/i, 'ring'],
  [/consensus|quorum|\bcluster\b|node [a-d]\b|shard set/i, 'cluster'],
  [/\bcache\b|redis|memcache|\bkv\b|varnish/i, 'cache'],
  [/object store|media storage|storage layer|\bbucket\b|\bfiles?\b|blob/i, 'bucket'],
  [/\bwarehouse\b|database|\bdb\b|\bstore\b|shard [a-d]\b|replica|\bleader\b|follower|\bprimary\b|sharded|\borders\b|\bposts\b/i, 'database'],
  [/queue|dead letters|backlog|\bevents\b/i, 'queue'],
  [/stream|ingest|processor/i, 'stream'],
  [/chat|ws gateway|presence|realtime|websocket|\bsocket\b/i, 'chat'],
  [/ci pipeline|\bdeploy(ment)?\b|environments|\bblue\b|\bgreen\b/i, 'rocket'],
  [/pipeline/i, 'pipeline'],
  [/key service|key store|\bkeys?\b|\bkms\b|\bhsm\b|id service|unique id/i, 'key'],
  [/encrypt|vault|\bsecret|cipher/i, 'lock'],
  [/auth|trusted|firewall|\bwaf\b|security|policy/i, 'shield'],
  [/registry|service map|discovery|catalog/i, 'registry'],
  [/dashboard/i, 'dashboard'],
  [/observ|metrics|analytics|\bapm\b|telemetry|\blogs?\b/i, 'chart'],
  [/users?\b|creator|visitor|customer/i, 'user'],
  [/\bbrowser\b|\bclient/i, 'monitor'],
  [/news feed|timeline|\bwall\b/i, 'list'],
  [/shortener|redirect|\burl\b|\blink\b/i, 'link'],
  [/\bcdn\b|\bedge\b|\bgeo\b/i, 'globe'],
  [/\bcloud\b/i, 'cloud'],
  [/function|lambda/i, 'function'],
  [/container|\bpod\b|kubernetes|\bk8s\b|docker/i, 'container'],
  [/gateway|\bapi\b|\bproxy\b/i, 'gateway'],
  [/transport|\btcp\b|\btls\b|network|handshake/i, 'network'],
  [/server|service|\bapp\b|tier|pool|worker|producer|origin|compute|layer|\bvm\b|host/i, 'server'],
];

export function iconOf(node: TopoNode): IconKind {
  if (node.kind) return node.kind;
  const hay = `${node.id} ${node.label}`;
  for (const [re, kind] of RULES) if (re.test(hay)) return kind;
  return 'box';
}
