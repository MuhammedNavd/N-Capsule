# N-Capsule

**One request, hop by hop.** N-Capsule is an interactive request-lifecycle lab: 40 lessons across 9 modules, 208 animated steps and a latency simulator that separates network time from compute time.

Live: https://n-capsule.vercel.app

## What is inside

- **Learn** — every lesson walks the same request through a scene-aware diagram (17 topologies), with copy, metrics and a step timeline. Progress is tracked per visit — a link opened in a new tab or window, and any private window, starts at zero.
- **Simulator** — tune RTT, DB time, assets, protocol, DNS cache and CDN, then read the waterfall, diagnosis and shareable URL. Presets come from the N-Capsule endpoint.

## Endpoint

`GET /api/n-capsule.json` returns the product metadata, presets and formulas. In production:

```
https://n-capsule.vercel.app/api/n-capsule.json
```

## Tutor agent

The floating **Ask the tutor** button opens a chat that is grounded in the 40 lessons and can move the reader with a `goto_step` tool. It runs as a Vercel Node function at `/api/tutor`, so the model key never reaches the browser.

```bash
bun run dev:api    # function + mock replies on 127.0.0.1:8787
bun run dev        # vite proxies /api/tutor to it
```

Without `ZAI_API_KEY` the function refuses to run in production and answers from a mock stream outside it. Set the key in Vercel → Project → Settings → Environment Variables; optional overrides are in `.env.example`. The default model is `glm-4.7-flash`, which is free at the provider; `ZAI_MODEL` switches it.

`src/server/tutorHandler.ts` is the source; Vercel does not compile TS imported from outside `api/`, so `bun run build:api` bundles it into the committed `api/tutor.mjs`. Edit the source, never the bundle; CI fails when the bundle is stale.

Guardrails in `src/server/tutorHandler.ts` and the rest of `src/server/`:

- same-origin `Origin` check, POST only, 24 KB body cap, 8-turn / 6 000-character history;
- signed `HttpOnly` cookie for 40 messages per visitor per UTC day (HMAC with a server-only secret);
- in-memory limits of 10 requests/minute and 80/day per IP plus 500/day per instance, which bound abuse even when cookies are cleared;
- `max_tokens: 400`, one tool round trip, 25 s upstream timeout;
- `check_url` re-validates scheme, credentials, port (80/443), hostname and every DNS answer, and repeats that on each redirect, then drops the response body — private, loopback, CGNAT, link-local and documentation ranges are blocked.

## Scripts

```bash
bun install
bun run dev            # http://127.0.0.1:5173
bun run dev:api        # build + serve the tutor function (mock unless ZAI_API_KEY is set)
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
