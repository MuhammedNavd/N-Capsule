import type { ReactNode } from 'react';
import type { IconKind } from '../types';

/**
 * Full-colour architecture symbols in the idiom of a draw.io cloud shape
 * library: a database is a green-topped cylinder, a cache is a blue memory
 * chip with pins, a CDN is a blue globe, a firewall is a shield, a queue is a
 * stack of coloured messages. Every shape is an opaque fill, so the layered
 * base-plus-badge compositions stay readable at diagram sizes and in both
 * themes (no gradients, no currentColor tinting).
 */
const P = {
  blue: '#5AA9E6',
  blueMid: '#3F8FD0',
  blueDeep: '#2C6E9E',
  ice: '#DDEEFB',
  pale: '#E9EFF4',
  green: '#8CCB62',
  greenMid: '#5FAE72',
  greenDeep: '#3F8A5C',
  amber: '#F5C044',
  amberDeep: '#D0961F',
  violet: '#9C88DF',
  violetDeep: '#6F59B8',
  red: '#DC6A5E',
  slate: '#94A1AC',
  slateLight: '#C6D0D8',
  white: '#FFFFFF',
};

const diamond = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r} ${cx + r} ${cy} ${cx} ${cy + r} ${cx - r} ${cy}z`;

const PATHS: Record<IconKind, ReactNode> = {
  database: (
    <>
      <path d="M6 8.6h20v15.2c0 2.3-4.5 3.9-10 3.9S6 26.1 6 23.8z" fill={P.blue} />
      <path
        d="M6 15.4c1.8 1.8 5.4 2.8 10 2.8s8.2-1 10-2.8v3.4c-1.8 1.8-5.4 2.8-10 2.8s-8.2-1-10-2.8z"
        fill={P.blueMid}
      />
      <ellipse cx="16" cy="8.6" rx="10" ry="3.7" fill={P.green} />
      <ellipse cx="16" cy="8.6" rx="6.4" ry="2" fill={P.greenDeep} opacity="0.35" />
    </>
  ),
  cache: (
    <>
      <g stroke={P.slateLight} strokeWidth="2.6" strokeLinecap="round">
        <path d="M11 6v3M16 6v3M21 6v3M11 23v3M16 23v3M21 23v3M6 11h3M6 16h3M6 21h3M23 11h3M23 16h3M23 21h3" />
      </g>
      <rect x="7.5" y="7.5" width="17" height="17" rx="3.4" fill={P.blueMid} />
      <rect x="11" y="11" width="10" height="10" rx="2.2" fill={P.ice} />
      <path d="M17.4 12.2 13.8 17h2.8l-1 3.3 3.8-4.9h-2.9z" fill={P.amberDeep} />
    </>
  ),
  bucket: (
    <>
      <path d="M4.4 8.6h8.2l2.4 2.8h10.6v3.2H4.4z" fill={P.amberDeep} />
      <path d="M4.4 12.8h23.2v12.4a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2z" fill={P.amber} />
      <rect x="8" y="17.2" width="12.4" height="2.4" rx="1.2" fill={P.white} opacity="0.8" />
    </>
  ),
  queue: (
    <>
      <rect x="3.6" y="5.2" width="18.4" height="5.6" rx="2.2" fill={P.blue} />
      <rect x="3.6" y="13.2" width="18.4" height="5.6" rx="2.2" fill={P.green} />
      <rect x="3.6" y="21.2" width="18.4" height="5.6" rx="2.2" fill={P.amber} />
      <path d="M24.4 13.4 28 16l-3.6 2.6" fill="none" stroke={P.slate} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  stream: (
    <>
      <g fill="none" strokeWidth="3.8" strokeLinecap="round">
        <path d="M5 9c3-2.8 6.2-2.8 9.2 0s6.2 2.8 9.2 0" stroke={P.blue} />
        <path d="M5 16c3-2.8 6.2-2.8 9.2 0s6.2 2.8 9.2 0" stroke={P.greenMid} />
        <path d="M5 23c3-2.8 6.2-2.8 9.2 0s6.2 2.8 9.2 0" stroke={P.amber} />
      </g>
    </>
  ),
  server: (
    <>
      <g fill={P.pale} stroke={P.slate} strokeWidth="1.4">
        <rect x="4.8" y="3.8" width="22.4" height="7.4" rx="2.2" />
        <rect x="4.8" y="12.3" width="22.4" height="7.4" rx="2.2" />
        <rect x="4.8" y="20.8" width="22.4" height="7.4" rx="2.2" />
      </g>
      <g fill={P.blueMid}>
        <rect x="8" y="6.5" width="10" height="2" rx="1" />
        <rect x="8" y="15" width="10" height="2" rx="1" />
        <rect x="8" y="23.5" width="10" height="2" rx="1" />
      </g>
      <circle cx="22.6" cy="7.5" r="1.4" fill={P.green} />
      <circle cx="22.6" cy="16" r="1.4" fill={P.amber} />
      <circle cx="22.6" cy="24.5" r="1.4" fill={P.green} />
    </>
  ),
  function: (
    <>
      <rect x="4.4" y="4.4" width="23.2" height="23.2" rx="5.2" fill={P.violet} />
      <path
        d="M10.4 24.4 17 8.4M12.8 16.6 23.2 24.4"
        fill="none"
        stroke={P.white}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </>
  ),
  container: (
    <>
      <path d="M16 3.4 28 9.8v12.4L16 28.6 4 22.2V9.8z" fill={P.blueMid} />
      <path d="M4 9.8 16 16.2v12.4L4 22.2z" fill={P.blueDeep} />
      <path d="M16 3.4 28 9.8 16 16.2 4 9.8z" fill={P.ice} />
    </>
  ),
  balancer: (
    <>
      <g fill="none" stroke={P.slate} strokeWidth="2.2" strokeLinecap="round">
        <path d="M16 10.8v3.6M16 14.4c0 4.8-8 3.2-8 8.4M16 14.4c0 4.8 8 3.2 8 8.4" />
      </g>
      <circle cx="16" cy="7.4" r="4" fill={P.blueMid} />
      <circle cx="8" cy="26.2" r="3.4" fill={P.green} />
      <circle cx="24" cy="26.2" r="3.4" fill={P.green} />
    </>
  ),
  gateway: (
    <>
      <rect x="8" y="4.8" width="16" height="22.4" rx="3.2" fill={P.blueMid} />
      <path d="M12 27.2v-9.6a4 4 0 0 1 8 0v9.6" fill={P.ice} />
      <circle cx="18.8" cy="19.6" r="1.1" fill={P.amberDeep} />
      <path d="M3.4 9h2.4M3.4 23h2.4M26.2 9h2.4M26.2 23h2.4" stroke={P.slateLight} strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  globe: (
    <>
      <circle cx="16" cy="16" r="11.2" fill={P.blue} />
      <g fill="none" stroke={P.white} strokeOpacity="0.75" strokeWidth="1.4">
        <ellipse cx="16" cy="16" rx="4.8" ry="11.2" />
        <path d="M5.4 12h21.2M5.4 20h21.2" />
      </g>
      <path
        d="M9 8.2c3 1.6 4.6 3.4 4.6 5.4 0 1.6-1 2.6-1 4 0 1.2.8 2 1.8 3"
        fill="none"
        stroke={P.green}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </>
  ),
  cloud: (
    <>
      <g fill={P.blue}>
        <circle cx="11.4" cy="18.6" r="5.6" />
        <circle cx="17.8" cy="14.6" r="6.6" />
        <circle cx="23" cy="19" r="4.8" />
        <rect x="14.4" y="19" width="10" height="5.4" rx="2.7" />
      </g>
      <path d="M12.2 21.2h8.6" stroke={P.ice} strokeWidth="2" strokeLinecap="round" opacity="0.9" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4.6" width="26" height="17.8" rx="3" fill={P.slate} />
      <rect x="5.2" y="6.8" width="21.6" height="13.4" rx="1.8" fill={P.ice} />
      <path d="M5.2 6.8h21.6v4.4H5.2z" fill={P.blueMid} />
      <path d="M12.6 22.4h6.8l1.2 4.2h-9.2z" fill={P.slateLight} />
      <rect x="10.4" y="26" width="11.2" height="2.2" rx="1.1" fill={P.slate} />
    </>
  ),
  user: (
    <>
      <circle cx="16" cy="9.6" r="5.2" fill={P.blue} />
      <path d="M5.6 27.8a10.4 10.4 0 0 1 20.8 0z" fill={P.blueMid} />
    </>
  ),
  dashboard: (
    <>
      <rect x="3.6" y="4.2" width="24.8" height="23.6" rx="3" fill={P.pale} stroke={P.slate} strokeWidth="1.3" />
      <path d="M6.6 4.2h18.8a3 3 0 0 1 3 3v4H3.6v-4a3 3 0 0 1 3-3z" fill={P.blueMid} />
      <g fill={P.white}>
        <circle cx="7.2" cy="7.8" r="1" />
        <circle cx="10.4" cy="7.8" r="1" />
        <circle cx="13.6" cy="7.8" r="1" />
      </g>
      <rect x="6.8" y="14.4" width="7.6" height="9.8" rx="1.8" fill={P.ice} />
      <rect x="8.4" y="18.4" width="4.4" height="5.8" rx="1.2" fill={P.blue} />
      <path d="M18.4 24.2v-4.6" stroke={P.amberDeep} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M22 24.2v-7.8" stroke={P.greenMid} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M25.4 24.2v-2.8" stroke={P.violet} strokeWidth="2.8" strokeLinecap="round" />
    </>
  ),
  chip: (
    <>
      <rect x="6.4" y="12.4" width="13.2" height="14.4" rx="3" fill={P.pale} stroke={P.slate} strokeWidth="1.4" />
      <path d="M11.4 12.4V8.6" stroke={P.slate} strokeWidth="2" strokeLinecap="round" />
      <circle cx="11.4" cy="7.6" r="1.4" fill={P.blueMid} />
      <circle cx="11.6" cy="21.4" r="2" fill={P.blueMid} />
      <path
        d="M18.4 20.4a5 5 0 0 1 5 5M18.4 15.4a10 10 0 0 1 10 10"
        fill="none"
        stroke={P.greenMid}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  key: (
    <>
      <circle cx="10.2" cy="10.6" r="5.4" fill="none" stroke={P.amber} strokeWidth="3.6" />
      <circle cx="10.2" cy="10.6" r="1.9" fill={P.amberDeep} />
      <path d="M13.9 14.3 25.6 26" fill="none" stroke={P.amber} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M20.6 21 23.2 18.4M23.2 23.6l2.6-2.6" fill="none" stroke={P.amber} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  shield: (
    <>
      <path d="M16 3.6 27 7.8v9.6c0 6.2-4.8 10-11 11.8C9.8 27.4 5 23.6 5 17.4V7.8z" fill={P.blueMid} />
      <path d="M16 6.6 24 9.6v7.4c0 4.6-3.4 7.6-8 9-4.6-1.4-8-4.4-8-9V9.6z" fill={P.ice} />
      <path
        d="M11.8 16.2l3 3 5.6-6"
        fill="none"
        stroke={P.greenMid}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  lock: (
    <>
      <path d="M10.6 15V11a5.4 5.4 0 0 1 10.8 0v4" fill="none" stroke={P.slate} strokeWidth="3.6" />
      <rect x="5.8" y="14" width="20.4" height="13.6" rx="3.4" fill={P.blueMid} />
      <circle cx="16" cy="19.6" r="2.1" fill={P.amber} />
      <path d="M16 20.8v3.2" stroke={P.amber} strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  ring: (
    <>
      <circle cx="16" cy="16" r="10.4" fill="none" stroke={P.violet} strokeWidth="4.6" />
      <circle cx="16" cy="5.6" r="3" fill={P.blue} />
      <circle cx="25" cy="21.2" r="3" fill={P.green} />
      <circle cx="7" cy="21.2" r="3" fill={P.amber} />
    </>
  ),
  cluster: (
    <>
      <path d="M16 13v4M13.6 17.8 10 20.8M18.4 17.8 22 20.8" fill="none" stroke={P.slateLight} strokeWidth="2.2" strokeLinecap="round" />
      <path d={diamond(16, 8.4, 5.4)} fill={P.blueMid} />
      <path d={diamond(8.4, 24, 4.6)} fill={P.green} />
      <path d={diamond(23.6, 24, 4.6)} fill={P.violet} />
    </>
  ),
  registry: (
    <>
      <rect x="3.8" y="4.2" width="10.6" height="10.6" rx="2.4" fill={P.blueMid} />
      <rect x="17.6" y="4.2" width="10.6" height="10.6" rx="2.4" fill={P.green} />
      <rect x="3.8" y="18" width="10.6" height="10.6" rx="2.4" fill={P.amber} />
      <rect x="17.6" y="18" width="10.6" height="10.6" rx="2.4" fill={P.violet} />
    </>
  ),
  pipeline: (
    <>
      <path d="M9 16h14" stroke={P.slateLight} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="6" cy="16" r="4.2" fill={P.blueMid} />
      <circle cx="16" cy="16" r="4.2" fill={P.greenMid} />
      <circle cx="26" cy="16" r="4.2" fill={P.amber} />
    </>
  ),
  rocket: (
    <>
      <path d="M16 2.8c4.6 3.4 6.8 7.6 6.8 12.2L16 21.6l-6.8-6.6c0-4.6 2.2-8.8 6.8-12.2z" fill={P.pale} stroke={P.slate} strokeWidth="1.4" />
      <path d="M9.2 13.4 4.6 19.6l4.6-1z" fill={P.blueMid} />
      <path d="M22.8 13.4 27.4 19.6l-4.6-1z" fill={P.blueMid} />
      <circle cx="16" cy="11.2" r="3.2" fill={P.blue} />
      <path d="M16 22c-1.6 1.8-2 4.2-.4 6.4 1.6-2.2 2-4.6.4-6.4z" fill={P.amber} />
    </>
  ),
  chat: (
    <>
      <path
        d="M7 5.4h18a3.4 3.4 0 0 1 3.4 3.4v9.6a3.4 3.4 0 0 1-3.4 3.4h-9.6L8.4 28v-6.2H7a3.4 3.4 0 0 1-3.4-3.4V8.8A3.4 3.4 0 0 1 7 5.4z"
        fill={P.blueMid}
      />
      <g fill={P.white} opacity="0.92">
        <circle cx="11" cy="13.6" r="1.7" />
        <circle cx="16" cy="13.6" r="1.7" />
        <circle cx="21" cy="13.6" r="1.7" />
      </g>
    </>
  ),
  list: (
    <>
      <rect x="5" y="3.6" width="22" height="24.8" rx="3" fill={P.pale} stroke={P.slate} strokeWidth="1.3" />
      <path d="M8 3.6h16a3 3 0 0 1 3 3v3.6H5V6.6a3 3 0 0 1 3-3z" fill={P.blueMid} />
      <g fill={P.slateLight}>
        <rect x="8.6" y="13.4" width="14.8" height="2.2" rx="1.1" />
        <rect x="8.6" y="17.6" width="14.8" height="2.2" rx="1.1" />
        <rect x="8.6" y="21.8" width="9" height="2.2" rx="1.1" />
      </g>
    </>
  ),
  link: (
    <>
      <rect x="6.4" y="10.6" width="13.4" height="10.8" rx="5.4" fill="none" stroke={P.greenMid} strokeWidth="3.4" />
      <rect x="12.2" y="10.6" width="13.4" height="10.8" rx="5.4" fill="none" stroke={P.blueMid} strokeWidth="3.4" />
    </>
  ),
  chart: (
    <>
      <rect x="3.6" y="4.4" width="24.8" height="23.2" rx="3" fill={P.pale} stroke={P.slate} strokeWidth="1.3" />
      <path d="M7.4 24.4V15.2" stroke={P.blueMid} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M12.4 24.4V9.4" stroke={P.amberDeep} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M17.4 24.4v-5.6" stroke={P.greenMid} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M22.4 24.4V13" stroke={P.violet} strokeWidth="3.4" strokeLinecap="round" />
    </>
  ),
  search: (
    <>
      <circle cx="13.4" cy="13.4" r="8" fill={P.ice} stroke={P.blueMid} strokeWidth="3.2" />
      <path d="M19.6 19.6 27 27" fill="none" stroke={P.slate} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M10.2 11a4.6 4.6 0 0 1 3.4-1.6" fill="none" stroke={P.white} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  network: (
    <>
      <g fill="none" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 10.6h16.6l-3.6-3.6" stroke={P.blueMid} />
        <path d="M27 21.4H10.4l3.6 3.6" stroke={P.greenMid} />
      </g>
    </>
  ),
  box: (
    <>
      <path d="M16 3.6 28 9.8v12.4L16 28.6 4 22.2V9.8z" fill={P.slateLight} />
      <path d="M4 9.8 16 16.2v12.4L4 22.2z" fill={P.slate} />
      <path d="M28 9.8 16 16.2v12.4l12-6.2z" fill={P.blueMid} />
      <circle cx="16" cy="16.2" r="2.2" fill={P.white} />
    </>
  ),
};

export function Icon({ kind, size = 24 }: { kind: IconKind; size?: number }) {
  return <g transform={`scale(${size / 32})`}>{PATHS[kind]}</g>;
}
