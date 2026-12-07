import { lookup } from 'node:dns/promises';
import { isBlockedHost, isPrivateAddress } from '../lib/netGuard';

export type ProbeOutcome =
  | { ok: true; status: number; url: string; contentType: string; ms: number; redirects: number }
  | { ok: false; error: string };

const TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 3;

class GuardError extends Error {}

function parsePort(url: URL): number {
  if (url.port) return Number(url.port);
  return url.protocol === 'https:' ? 443 : 80;
}

/**
 * Everything here exists to keep the server from becoming an SSRF proxy:
 * scheme, credentials and port allowlist, hostname blocklist, then a DNS
 * resolution whose every answer must be public. It runs again on every
 * redirect hop.
 */
async function assertPublic(url: URL): Promise<void> {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new GuardError('Only http and https URLs can be checked.');
  }
  if (url.username || url.password) {
    throw new GuardError('URLs with embedded credentials are blocked.');
  }
  const port = parsePort(url);
  if (port !== 80 && port !== 443) {
    throw new GuardError('Only ports 80 and 443 can be checked.');
  }
  if (isBlockedHost(url.hostname)) {
    throw new GuardError('Private, loopback and internal hosts are blocked.');
  }
  let rows: { address: string }[];
  try {
    rows = await lookup(url.hostname, { all: true, verbatim: true });
  } catch {
    throw new GuardError('DNS lookup failed for that host.');
  }
  if (!rows.length) throw new GuardError('That host has no DNS records.');
  for (const row of rows) {
    if (isPrivateAddress(row.address)) {
      throw new GuardError('That host resolves to a private address; blocked.');
    }
  }
}

export async function probePublicUrl(raw: string): Promise<ProbeOutcome> {
  let target: URL;
  try {
    target = new URL(raw.trim());
  } catch {
    return { ok: false, error: 'That is not a valid URL. Include https://.' };
  }

  const started = Date.now();
  let url = target;
  let redirects = 0;

  try {
    for (;;) {
      await assertPublic(url);
      const response = await fetch(url, {
        method: 'GET',
        redirect: 'manual',
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'user-agent': 'N-Capsule-tutor-probe/1.0', accept: 'text/html,*/*;q=0.5' },
      });

      const location = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel();
        if (redirects >= MAX_REDIRECTS) return { ok: false, error: 'Too many redirects.' };
        redirects += 1;
        url = new URL(location, url);
        continue;
      }

      // Headers are the whole answer; drop the body so the probe cannot be
      // used as a download proxy.
      await response.body?.cancel();
      return {
        ok: true,
        status: response.status,
        url: url.toString(),
        contentType: response.headers.get('content-type') ?? 'unknown',
        ms: Date.now() - started,
        redirects,
      };
    }
  } catch (err) {
    if (err instanceof GuardError) return { ok: false, error: err.message };
    const name = err instanceof Error ? err.name : '';
    if (name === 'TimeoutError' || name === 'AbortError') return { ok: false, error: 'Timed out after 5 s.' };
    return { ok: false, error: 'Unreachable from the server (DNS or network).' };
  }
}
