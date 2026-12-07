// Shared host/address guard. Used by the browser probe and, with DNS checks on
// top, by the tutor's server-side URL tool. Keep this module free of node and
// browser APIs so both sides can import it.

const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function v4Parts(ip: string): number[] | null {
  const m = ip.match(V4);
  if (!m) return null;
  const parts = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  return parts.every((p) => p >= 0 && p <= 255) ? parts : null;
}

/** True for loopback, link-local, private, CGNAT, documentation, multicast and reserved IPv4/IPv6. */
export function isPrivateAddress(raw: string): boolean {
  const ip = raw.toLowerCase().replace(/^\[|\]$/g, '');
  const v4 = v4Parts(ip);
  if (v4) {
    const [a, b, c] = v4;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 88 && c === 99) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a === 198 && b === 51 && c === 100) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    if (a >= 224) return true;
    return false;
  }

  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('::ffff:')) {
    const tail = ip.slice(7);
    if (tail.includes('.')) return isPrivateAddress(tail);
    const groups = tail.split(':');
    if (groups.length === 2) {
      const hi = Number.parseInt(groups[0], 16);
      const lo = Number.parseInt(groups[1], 16);
      if (Number.isFinite(hi) && Number.isFinite(lo)) {
        return isPrivateAddress([hi >> 8, hi & 255, lo >> 8, lo & 255].join('.'));
      }
    }
    return true;
  }
  // fc00::/7 unique-local, fe80::/10 link-local, ff00::/8 multicast.
  if (/^f[cd]/.test(ip)) return true;
  if (/^fe[89ab]/.test(ip)) return true;
  if (/^ff/.test(ip)) return true;
  return false;
}

/** True for names that can only mean a local or internal service. */
export function isBlockedHost(raw: string): boolean {
  const host = raw.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    return true;
  }
  if (host.includes(':')) return isPrivateAddress(host);
  if (v4Parts(host)) return isPrivateAddress(host);
  // A single-label name is an internal hostname, not a public site.
  if (!host.includes('.')) return true;
  return false;
}
