// Local harness for the tutor function. Vite does not run Vercel functions, so
// `bun run dev:api` starts this on 8787 and vite.config.ts proxies /api/tutor.
// With no ZAI_API_KEY the handler answers from its mock path; production never
// takes that path.
import { createServer } from 'node:http';
import handler from '../api/tutor.mjs';

const requested = Number(process.env.PORT ?? '');
const port = Number.isFinite(requested) && requested > 0 ? requested : 8787;

createServer((req, res) => {
  void handler(req, res).catch((err: unknown) => {
    console.error('[tutor] handler crashed', err);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'Handler crashed.', code: 'crash' }));
  });
}).listen(port, '127.0.0.1', () => {
  console.log(`tutor api → http://127.0.0.1:${port}/api/tutor`);
});
