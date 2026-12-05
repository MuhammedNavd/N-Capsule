export type Protocol = 'http1' | 'h2' | 'h3';

export type SimConfig = {
  rtt: number;
  dnsCache: boolean;
  protocol: Protocol;
  db: number;
  cdn: boolean;
  assets: number;
  app: number;
  kb: number;
};

export type StageKey = 'dns' | 'handshake' | 'request' | 'app' | 'db' | 'download' | 'assets';

export type Stage = {
  key: StageKey;
  label: string;
  hint: string;
  ms: number;
  kind: 'network' | 'compute';
};

export type SimResult = {
  stages: Stage[];
  dns: number;
  handshake: number;
  request: number;
  app: number;
  db: number;
  download: number;
  assets: number;
  ready: number;
  full: number;
  network: number;
  compute: number;
  networkShare: number;
  effectiveRtt: number;
  originHop: number;
  handshakeRtts: number;
};

export const DEFAULT_CONFIG: SimConfig = {
  rtt: 30,
  dnsCache: false,
  protocol: 'h2',
  db: 15,
  cdn: false,
  assets: 40,
  app: 10,
  kb: 120,
};

const r5 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function compute(cfg: SimConfig): SimResult {
  const effectiveRtt = cfg.cdn ? Math.min(cfg.rtt, 24) : cfg.rtt;
  const originHop = cfg.cdn ? 30 : 0;
  const handshakeRtts = cfg.protocol === 'h3' ? 1 : 2;
  const scale = Math.pow(effectiveRtt / 30, 0.58);

  const dns = cfg.dnsCache ? 0 : 20;
  const handshake = handshakeRtts * effectiveRtt;
  const request = effectiveRtt + originHop;
  const app = cfg.app;
  const db = cfg.db;
  const download = Math.round(cfg.kb * 0.1667 * scale);

  const assetsMs =
    cfg.assets <= 0
      ? 0
      : cfg.protocol === 'http1'
        ? Math.ceil(cfg.assets / 6) * (effectiveRtt + 8)
        : Math.round(cfg.assets * 1.8 + 20 * scale + 28);

  const ready = dns + handshake + request + app + db + download;
  const full = ready + assetsMs;
  const network = dns + handshake + request + download;
  const computeTier = app + db;

  const protoHint =
    cfg.protocol === 'http1' ? '6 conns · queued' : cfg.protocol === 'h3' ? '1 RTT · QUIC' : '1 conn · muxed';

  const stages: Stage[] = [
    { key: 'dns', label: 'DNS lookup', hint: cfg.dnsCache ? 'ttl cache hit' : 'cold resolver walk', ms: dns, kind: 'network' },
    { key: 'handshake', label: 'TCP + TLS', hint: `${handshakeRtts} × ${Math.round(effectiveRtt)} ms RTT`, ms: handshake, kind: 'network' },
    { key: 'request', label: 'Request trip', hint: cfg.cdn ? 'edge → origin +30 ms' : '1 RTT to origin', ms: request, kind: 'network' },
    { key: 'app', label: 'App logic', hint: 'routing + auth + SQL', ms: app, kind: 'compute' },
    { key: 'db', label: 'DB query', hint: db > 100 ? 'table scan' : 'indexed lookup', ms: db, kind: 'compute' },
    { key: 'download', label: 'HTML download', hint: `${cfg.kb} KB document`, ms: download, kind: 'network' },
    { key: 'assets', label: 'Assets', hint: `${cfg.assets} files · ${protoHint}`, ms: assetsMs, kind: 'network' },
  ];

  return {
    stages,
    dns,
    handshake: r5(handshake),
    request: r5(request),
    app,
    db,
    download,
    assets: assetsMs,
    ready: r5(ready),
    full: r5(full),
    network: r5(network),
    compute: r5(computeTier),
    networkShare: ready > 0 ? network / ready : 0,
    effectiveRtt,
    originHop,
    handshakeRtts,
  };
}

export type Diagnosis = {
  tone: 'red' | 'amber' | 'green';
  label: string;
  title: string;
  body: string;
  fixes: string[];
  share: number;
};

export function diagnose(cfg: SimConfig, m: SimResult): Diagnosis {
  const dbShare = m.db / m.ready;
  const transit = m.dns + m.handshake + m.request;
  const transitShare = transit / m.ready;
  const assetShare = m.full > 0 ? m.assets / m.full : 0;

  if (assetShare >= 0.55) {
    return {
      tone: 'amber',
      label: 'Bottleneck found · assets',
      title: 'The sub-resource phase dominates',
      body: `${cfg.assets} assets add ${Math.round(m.assets)} ms — ${Math.round(assetShare * 100)}% of the ${Math.round(m.full)} ms full load. The HTML is already fast.`,
      fixes: ['Compress + modern formats', 'Preload the critical path', 'Lazy-load below the fold'],
      share: assetShare,
    };
  }
  if (dbShare >= 0.3) {
    return {
      tone: 'red',
      label: 'Bottleneck found · compute',
      title: 'The database is eating the page',
      body: `DB execution is ${Math.round(m.db)} ms — ${Math.round(dbShare * 100)}% of initial page ready. The network is fine; the query is not.`,
      fixes: ['EXPLAIN ANALYZE the query', 'Add a composite index', 'Cache the result set'],
      share: dbShare,
    };
  }
  if (transitShare >= 0.55) {
    return {
      tone: 'amber',
      label: 'Bottleneck found · network',
      title: 'You are paying for round trips',
      body: `${Math.round(transit)} ms — ${Math.round(transitShare * 100)}% of page ready — is distance and handshakes. Shaving code will not move this number.`,
      fixes: ['Terminate TLS at the edge', 'Enable HTTP/3 / QUIC', 'Reuse connections + DNS cache'],
      share: transitShare,
    };
  }
  if (m.dns > 0) {
    return {
      tone: 'green',
      label: 'Small win available',
      title: 'A cold DNS lookup is still on the bill',
      body: `The resolver costs ${Math.round(m.dns)} ms once. Cacheable for the TTL window — free money on every repeat visit.`,
      fixes: ['Raise the TTL', 'preconnect to the origin', 'Keep-alive across pages'],
      share: m.dns / m.ready,
    };
  }
  return {
    tone: 'green',
    label: 'Balanced budget',
    title: 'No single stage dominates',
    body: `Network is ${Math.round(m.networkShare * 100)}% and compute ${Math.round((m.compute / m.ready) * 100)}%. Next lever: reduce bytes or move the origin closer.`,
    fixes: ['Compress HTML', 'Regional read replica', 'Cache at the edge'],
    share: m.networkShare,
  };
}

export function parseConfig(raw: string | null): SimConfig | null {
  if (!raw) return null;
  try {
    const p = new URLSearchParams(raw);
    const out: SimConfig = { ...DEFAULT_CONFIG };
    // Keep deep links inside the same ranges the sliders expose.
    if (p.has('rtt')) out.rtt = clamp(Number(p.get('rtt')) || 30, 10, 300);
    if (p.has('db')) out.db = clamp(Number(p.get('db')) || 15, 5, 600);
    if (p.has('assets')) out.assets = clamp(Number(p.get('assets')) || 0, 0, 120);
    if (p.has('dns')) out.dnsCache = p.get('dns') === '1';
    if (p.has('cdn')) out.cdn = p.get('cdn') === '1';
    const proto = p.get('proto');
    if (proto === 'http1' || proto === 'h2' || proto === 'h3') out.protocol = proto;
    return out;
  } catch {
    return null;
  }
}

export function serializeConfig(cfg: SimConfig): string {
  const p = new URLSearchParams();
  p.set('rtt', String(cfg.rtt));
  p.set('db', String(cfg.db));
  p.set('assets', String(cfg.assets));
  p.set('proto', cfg.protocol);
  p.set('dns', cfg.dnsCache ? '1' : '0');
  p.set('cdn', cfg.cdn ? '1' : '0');
  return p.toString();
}
