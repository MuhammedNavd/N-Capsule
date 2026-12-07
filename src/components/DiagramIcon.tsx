import type { ReactNode } from 'react';
import type { IconKind } from '../types';

/**
 * Hand-drawn 24×24 architecture glyphs. Stroke-only so they inherit the node
 * tone and stay crisp at the small sizes diagrams use; a few solid accents
 * (LEDs, bolts, dots) carry the meaning at a glance.
 */
const PATHS: Record<IconKind, ReactNode> = {
  database: (
    <>
      <ellipse cx="12" cy="5.8" rx="7" ry="2.7" />
      <path d="M5 5.8v12.4c0 1.5 3.13 2.7 7 2.7s7-1.2 7-2.7V5.8" />
      <path d="M5 12c0 1.5 3.13 2.7 7 2.7s7-1.2 7-2.7" />
    </>
  ),
  cache: (
    <>
      <rect x="6.6" y="6.6" width="10.8" height="10.8" rx="2.2" />
      <path d="M9.5 6.6V3.6M12 6.6V3.6M14.5 6.6V3.6M9.5 17.4v3M12 17.4v3M14.5 17.4v3M6.6 9.5H3.6M6.6 12H3.6M6.6 14.5H3.6M17.4 9.5h3M17.4 12h3M17.4 14.5h3" />
      <path d="M12.9 9.1 10.3 12.7h2.2l-.9 2.6 3-3.8h-2.3z" fill="currentColor" stroke="none" />
    </>
  ),
  bucket: (
    <>
      <path d="M5 6.6h14l-1.4 12.9a1.5 1.5 0 0 1-1.5 1.3H7.9a1.5 1.5 0 0 1-1.5-1.3z" />
      <ellipse cx="12" cy="6.6" rx="7" ry="2.3" />
    </>
  ),
  queue: (
    <>
      <rect x="3.4" y="5" width="13.2" height="3.6" rx="1.3" />
      <rect x="3.4" y="10.2" width="13.2" height="3.6" rx="1.3" />
      <rect x="3.4" y="15.4" width="13.2" height="3.6" rx="1.3" />
      <path d="M18.9 9.4 21.4 12l-2.5 2.6" />
    </>
  ),
  stream: (
    <>
      <path d="M3 8c2-2.2 4-2.2 6 0s4 2.2 6 0 4-2.2 6 0" />
      <path d="M3 12.6c2-2.2 4-2.2 6 0s4 2.2 6 0 4-2.2 6 0" />
      <path d="M3 17.2c2-2.2 4-2.2 6 0s4 2.2 6 0 4-2.2 6 0" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="4.2" width="16" height="6.8" rx="1.8" />
      <rect x="4" y="13" width="16" height="6.8" rx="1.8" />
      <circle cx="7.4" cy="7.6" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="7.4" cy="16.4" r="0.9" fill="currentColor" stroke="none" />
      <path d="M10.4 7.6h6M10.4 16.4h6" />
    </>
  ),
  function: (
    <>
      <path d="M12 3.2 19 7.2v9.6l-7 4-7-4V7.2z" />
      <path d="M13.4 8.4 9.4 13.2h2.9l-1.3 3 4-4.8h-2.9z" fill="currentColor" stroke="none" />
    </>
  ),
  container: (
    <>
      <path d="M12 3 20 7.4v9.2L12 21l-8-4.4V7.4z" />
      <path d="M4 7.4 12 12l8-4.6M12 12v9" />
    </>
  ),
  balancer: (
    <>
      <circle cx="12" cy="4.6" r="1.9" />
      <path d="M12 6.5v3.2M12 9.7c0 3.4-5.8 3.4-5.8 7.1M12 9.7c0 3.4 5.8 3.4 5.8 7.1" />
      <circle cx="6.2" cy="18.4" r="1.9" />
      <circle cx="17.8" cy="18.4" r="1.9" />
    </>
  ),
  gateway: (
    <>
      <path d="M4 20.4V11a8 8 0 0 1 16 0v9.4" />
      <path d="M9 20.4v-8.5a3 3 0 0 1 6 0v8.5" />
      <path d="M2.2 20.4h19.6" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <ellipse cx="12" cy="12" rx="3.7" ry="8.4" />
      <path d="M3.9 9.2h16.2M3.9 14.8h16.2" />
    </>
  ),
  cloud: (
    <path d="M7.6 18.4h9.6a3.9 3.9 0 0 0 .5-7.7 5.5 5.5 0 0 0-10.5-1.2A4.2 4.2 0 0 0 7.6 18.4z" />
  ),
  monitor: (
    <>
      <rect x="2.8" y="4.4" width="18.4" height="13" rx="2.2" />
      <path d="M2.8 8.4h18.4" />
      <path d="M12 17.4v3.2M8.8 20.6h6.4" />
      <circle cx="5.6" cy="6.4" r="0.8" fill="currentColor" stroke="none" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7.8" r="3.6" />
      <path d="M4.9 20.6a7.1 7.1 0 0 1 14.2 0" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3" y="3.6" width="18" height="16.8" rx="2.2" />
      <path d="M3 8.6h18M9 8.6v11.8" />
      <path d="M12.2 12.4h5.6M12.2 15.9h5.6" />
    </>
  ),
  chip: (
    <>
      <rect x="6.8" y="6.8" width="10.4" height="10.4" rx="2" />
      <rect x="10.1" y="10.1" width="3.8" height="3.8" rx="0.9" />
      <path d="M9.6 6.8V3.4M12 6.8V3.4M14.4 6.8V3.4M9.6 17.2v3.4M12 17.2v3.4M14.4 17.2v3.4M6.8 9.6H3.4M6.8 12H3.4M6.8 14.4H3.4M17.2 9.6h3.4M17.2 12h3.4M17.2 14.4h3.4" />
    </>
  ),
  key: (
    <>
      <circle cx="7.8" cy="16.2" r="3.5" />
      <path d="M10.3 13.7 20.6 3.4M17 7l2 2M14.3 9.7l2 2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 2.9l7.4 3v6.2c0 4.5-3.1 7.4-7.4 9.2-4.3-1.8-7.4-4.7-7.4-9.2V5.9z" />
      <path d="M8.8 11.8l2.3 2.3 4.2-4.4" />
    </>
  ),
  lock: (
    <>
      <rect x="4.8" y="10.4" width="14.4" height="10" rx="2.2" />
      <path d="M8.4 10.4V7.9a3.6 3.6 0 0 1 7.2 0v2.5" />
      <circle cx="12" cy="15.4" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  ring: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <circle cx="12" cy="3.8" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="19.1" cy="16.1" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="4.9" cy="16.1" r="1.5" fill="currentColor" stroke="none" />
      <path d="M12 12l7.1 4.1M12 12 4.9 16.1M12 12V3.8" opacity="0.45" />
    </>
  ),
  cluster: (
    <>
      <path d="M8 3.4 11.4 5.4v3.9L8 11.3 4.6 9.3V5.4z" />
      <path d="M16 3.4 19.4 5.4v3.9L16 11.3 12.6 9.3V5.4z" />
      <path d="M12 12.7 15.4 14.7v3.9L12 20.6 8.6 18.6v-3.9z" />
    </>
  ),
  registry: (
    <>
      <rect x="3.2" y="3.4" width="7" height="6.4" rx="1.6" />
      <rect x="13.8" y="3.4" width="7" height="6.4" rx="1.6" />
      <rect x="3.2" y="13.6" width="7" height="6.4" rx="1.6" />
      <rect x="13.8" y="13.6" width="7" height="6.4" rx="1.6" />
      <path d="M10.2 6.6h3.6M10.2 16.8h3.6M6.7 9.8v3.8M17.3 9.8v3.8" opacity="0.6" />
    </>
  ),
  pipeline: (
    <>
      <circle cx="4.6" cy="12" r="2.2" />
      <circle cx="12" cy="12" r="2.2" />
      <circle cx="19.4" cy="12" r="2.2" />
      <path d="M6.8 12h3M14.2 12h3" />
      <path d="M12 8.6V5.2M12 15.4v3.4" opacity="0.55" />
    </>
  ),
  rocket: (
    <>
      <path d="M12 2.8c3 2 4.6 5.2 4.6 8.7l-4.6 4.3-4.6-4.3c0-3.5 1.6-6.7 4.6-8.7z" />
      <circle cx="12" cy="8.7" r="1.7" />
      <path d="M7.9 13.6 5.2 16l.7-3.9M16.1 13.6 18.8 16l-.7-3.9M12 15.8v3.8" />
    </>
  ),
  chat: (
    <>
      <path d="M5.8 4.8h12.4a2.4 2.4 0 0 1 2.4 2.4v5.6a2.4 2.4 0 0 1-2.4 2.4h-7.4l-4.8 3.3v-3.3a2.4 2.4 0 0 1-2.6-2.4V7.2a2.4 2.4 0 0 1 2.4-2.4z" />
      <path d="M8 9.6h7.4M8 12.4h4.6" opacity="0.6" />
    </>
  ),
  list: (
    <>
      <rect x="3.4" y="4.2" width="17.2" height="15.6" rx="2.2" />
      <path d="M6.8 8.6h10M6.8 12h10M6.8 15.4h6" />
    </>
  ),
  link: (
    <>
      <path d="M10.2 13.8a4.1 4.1 0 0 0 5.8 0l2.4-2.4a4.1 4.1 0 0 0-5.8-5.8l-1.3 1.3" />
      <path d="M13.8 10.2a4.1 4.1 0 0 0-5.8 0l-2.4 2.4a4.1 4.1 0 0 0 5.8 5.8l1.3-1.3" />
    </>
  ),
  chart: (
    <>
      <path d="M3.6 3.6v16.8h16.8" />
      <path d="M7.6 16.8v-4.6M12 16.8V8.4M16.4 16.8v-3.4" />
    </>
  ),
  search: (
    <>
      <circle cx="10.6" cy="10.6" r="6.4" />
      <path d="M15.3 15.3 20.6 20.6" />
    </>
  ),
  network: (
    <>
      <path d="M3.4 8.2h13.4l-3.2-3.2" />
      <path d="M20.6 15.8H7.2l3.2 3.2" />
    </>
  ),
  box: (
    <>
      <rect x="4.2" y="4.2" width="15.6" height="15.6" rx="3" />
      <path d="M8.4 9.4h7.2M8.4 12.6h7.2M8.4 15.8h4.2" opacity="0.55" />
    </>
  ),
};

export function Icon({ kind, size = 24 }: { kind: IconKind; size?: number }) {
  return (
    <g
      transform={`scale(${size / 24})`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[kind]}
    </g>
  );
}
