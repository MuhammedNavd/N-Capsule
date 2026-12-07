import { createHmac, timingSafeEqual } from 'node:crypto';

export const LIMITS = {
  /** Signed cookie budget per visitor, per UTC day. */
  visitorPerDay: 40,
  /** Per client IP, whichever instance sees it. */
  ipPerMinute: 10,
  ipPerDay: 80,
  /** Per instance; the only backstop against distributed abuse without a database. */
  globalPerDay: 500,
};

export type Quota = { day: string; used: number };

export const utcDay = () => new Date().toISOString().slice(0, 10);

export function parseCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

const signature = (secret: string, payload: string) =>
  createHmac('sha256', secret).update(payload).digest('base64url');

export function readQuota(raw: string | null, secret: string): Quota | null {
  if (!raw) return null;
  const [version, day, count, mac] = raw.split('.');
  if (version !== 'v1' || !day || !count || !mac) return null;
  const expected = signature(secret, `${day}.${count}`);
  const given = Buffer.from(mac);
  const want = Buffer.from(expected);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return null;
  const used = Number(count);
  if (!Number.isInteger(used) || used < 0) return null;
  return { day, used };
}

export function signQuota(quota: Quota, secret: string): string {
  return `v1.${quota.day}.${quota.used}.${signature(secret, `${quota.day}.${quota.used}`)}`;
}

export function secondsToUtcMidnight(): number {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(60, Math.floor((next - now.getTime()) / 1000));
}

type IpBucket = { minute: number; minuteCount: number; day: string; dayCount: number };

const ipBuckets = new Map<string, IpBucket>();
let globalDay = '';
let globalCount = 0;

export type BudgetResult =
  | { ok: true }
  | { ok: false; reason: 'minute' | 'day' | 'global'; retryAfter: number };

/**
 * In-memory brakes. They keep one instance from spending an unbounded amount
 * even when a caller clears cookies or rotates addresses, and they reset with
 * the process. The signed cookie above is the durable per-visitor part.
 */
export function takeBudget(ip: string): BudgetResult {
  const now = Date.now();
  const today = utcDay();

  if (ipBuckets.size > 5000) ipBuckets.clear();

  const bucket = ipBuckets.get(ip) ?? { minute: now, minuteCount: 0, day: today, dayCount: 0 };
  if (now - bucket.minute >= 60_000) {
    bucket.minute = now;
    bucket.minuteCount = 0;
  }
  if (bucket.day !== today) {
    bucket.day = today;
    bucket.dayCount = 0;
  }

  if (bucket.minuteCount >= LIMITS.ipPerMinute) {
    ipBuckets.set(ip, bucket);
    return { ok: false, reason: 'minute', retryAfter: Math.ceil((bucket.minute + 60_000 - now) / 1000) };
  }
  if (bucket.dayCount >= LIMITS.ipPerDay) {
    ipBuckets.set(ip, bucket);
    return { ok: false, reason: 'day', retryAfter: secondsToUtcMidnight() };
  }
  if (globalDay !== today) {
    globalDay = today;
    globalCount = 0;
  }
  if (globalCount >= LIMITS.globalPerDay) {
    return { ok: false, reason: 'global', retryAfter: secondsToUtcMidnight() };
  }

  bucket.minuteCount += 1;
  bucket.dayCount += 1;
  globalCount += 1;
  ipBuckets.set(ip, bucket);
  return { ok: true };
}
