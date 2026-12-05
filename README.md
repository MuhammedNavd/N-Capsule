# N-Capsule

**One request, hop by hop.** N-Capsule is an interactive request-lifecycle lab: 40 lessons across 9 modules, 208 animated steps and a latency simulator that separates network time from compute time.

Live: https://n-capsule.vercel.app

## What is inside

- **Learn** — every lesson walks the same request through a scene-aware diagram (17 topologies), with copy, metrics and a step timeline. Progress is saved locally.
- **Simulator** — tune RTT, DB time, assets, protocol, DNS cache and CDN, then read the waterfall, diagnosis and shareable URL. Presets come from the N-Capsule endpoint.

## Endpoint

`GET /api/n-capsule.json` returns the product metadata, presets and formulas. In production:

```
https://n-capsule.vercel.app/api/n-capsule.json
```

## Scripts

```bash
bun install
bun run dev            # http://127.0.0.1:5173
bun run build          # tsc --noEmit + vite build
bun run preview        # preview the production build
bun run verify          # diagram + curriculum verifier
bun run test:e2e       # Playwright smoke suite (starts the dev server)
```

`bun scripts/verify-diagrams.ts` checks all 17 scene topologies, every lesson edge reference, label fit, edge clearance/crossing and curriculum coverage. Scene edges that are ambient background links are explicitly marked `context: true`; the verifier fails if one is animated or if an unmarked edge is never used.

## Structure

- `src/data/lessons/*` — 9 modules, 40 lessons, 208 steps.
- `src/data/scenes.ts` — 17 scene topologies.
- `src/components/Diagram.tsx` — scene geometry, edge lighting and packet animation.
- `src/components/Simulator.tsx` + `src/lib/model.ts` — latency model and diagnosis.
- `scripts/verify-diagrams.ts` — static verification.
- `tests/smoke.spec.ts` — browser smoke tests.

## Deploy

Vercel builds the Vite app with `npm run build` and serves `dist`. `public/api/n-capsule.json` is copied to `/api/n-capsule.json` by Vite. The project name (and therefore the endpoint host) is `n-capsule`.

## Keyboard

- `←` / `→` — previous / next step
- `Space` — play / pause
- `Ctrl/Cmd + K` — search lessons, steps and concepts
