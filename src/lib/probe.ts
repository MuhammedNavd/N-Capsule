export type ProbePhases = {
  dns: number | null;
  tcp: number | null;
  tls: number | null;
  ttfb: number | null;
};

export type ProbeResult =
  | {
      ok: true;
      url: string;
      /** Wall time of the first (cold-connection) request. */
      wall: number;
      /** Round-trip estimate usable as the simulator's User RTT. */
      rtt: number;
      rttSource: 'timing' | 'wall';
      phases: ProbePhases;
      detail: string;
    }
  | { ok: false; error: string };

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
  // Only IPv6 literals carry colons; the fc00::/7 and fe80::/10 tests must not
  // run against ordinary hostnames ("fdic.gov" starts with "fd" too).
  if (h === '::1' || h.startsWith('::ffff:')) return true;
  if (h.includes(':') && (/^f[cd]/.test(h) || h.startsWith('fe80'))) return true;
  const v4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 169 && b === 254) return true;
  }
  return false;
}

const hit = (url: URL, signal: AbortSignal) =>
  fetch(url.toString(), {
    mode: 'no-cors',
    cache: 'no-store',
    redirect: 'follow',
    signal,
  });

export async function probeUrl(raw: string): Promise<ProbeResult> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, error: 'That is not a valid URL. Include https://.' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, error: 'Only http and https URLs can be checked.' };
  }
  if (isPrivateHost(url.hostname)) {
    return { ok: false, error: 'Private and loopback hosts are blocked, same as the production SSRF guard.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  const started = performance.now();

  try {
    await hit(url, controller.signal);
    const wall = Math.round(performance.now() - started);

    // The socket is warm now: a second request costs one round trip plus server
    // time, which is the usable stand-in for RTT when timings are opaque.
    const reuseStart = performance.now();
    await hit(url, controller.signal);
    const reuse = Math.round(performance.now() - reuseStart);

    const entries = performance
      .getEntriesByType('resource')
      .filter((e) => (e as PerformanceResourceTiming).name.startsWith(url.origin)) as PerformanceResourceTiming[];
    const entry = entries[entries.length - 1];

    const span = (a?: number, b?: number) => {
      if (!entry || !a || !b || a <= 0 || b <= a) return null;
      return Math.round(b - a);
    };
    const phases: ProbePhases = {
      dns: span(entry?.domainLookupStart, entry?.domainLookupEnd),
      tcp: span(entry?.connectStart, entry && entry.secureConnectionStart > 0 ? entry.secureConnectionStart : entry?.connectEnd),
      tls: span(entry?.secureConnectionStart, entry?.connectEnd),
      ttfb: span(entry?.requestStart, entry?.responseStart),
    };

    let rtt: number;
    let rttSource: 'timing' | 'wall';
    if (entry && entry.connectStart > 0 && entry.connectEnd > entry.connectStart) {
      // TLS 1.3 spends TCP (1 RTT) + TLS (1 RTT) inside connectStart→connectEnd.
      rtt = Math.max(1, Math.round((entry.connectEnd - entry.connectStart) / 2));
      rttSource = 'timing';
    } else {
      rtt = Math.max(1, reuse);
      rttSource = 'wall';
    }

    const readable = rttSource === 'timing' || Object.values(phases).some((v) => v !== null);
    return {
      ok: true,
      url: url.toString(),
      wall,
      rtt,
      rttSource,
      phases,
      detail: readable
        ? rttSource === 'timing'
          ? 'Phase timings readable — RTT measured from connection setup.'
          : 'Phase timings readable; RTT is the warm-connection round trip.'
        : 'Reached. No Timing-Allow-Origin, so RTT is estimated from a warm-connection round trip.',
    };
  } catch (err) {
    const e = err as Error;
    const msg = e.name === 'AbortError' ? 'Timed out after 9 s.' : 'Unreachable from this browser (CORS, DNS or network).';
    return { ok: false, error: msg };
  } finally {
    clearTimeout(timer);
  }
}
