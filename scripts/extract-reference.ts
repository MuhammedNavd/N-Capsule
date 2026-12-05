/** Extracts the reference course outline + step copy into .logs/reference-lessons.json */
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync('.cloud-attachments/122f42dea63b6e008e60b64d1f558a07d0aeaaf99ae381e56f13fa140ecf4e94.txt', 'utf8');

// Module list, e.g. s=[{id:`foundations`,num:`01`,...lessons:[{id:`request-lifecycle`,title:`...`}]}]
const start = src.indexOf('s=[{id:`foundations`');
if (start < 0) throw new Error('modules array not found');
let depth = 0;
let end = start + 2;
for (let i = start + 2; i < src.length; i++) {
  const c = src[i];
  if (c === '[') depth++;
  else if (c === ']') {
    depth--;
    if (depth === 0) {
      end = i + 1;
      break;
    }
  }
}
const modulesText = src.slice(start + 2, end);

const modules = [];
for (const m of modulesText.matchAll(/\{id:`([^`]+)`,num:`(\d+)`,title:`([^`]+)`,color:`([^`]+)`,lessons:\[(.*?)\]\}/gs)) {
  const lessons = [...m[5].matchAll(/\{id:`([^`]+)`,title:`([^`]+)`(?:,ready:!0)?\}/g)].map((l) => ({
    id: l[1],
    title: l[2],
  }));
  modules.push({ id: m[1], num: m[2], title: m[3], color: m[4], lessons });
}

const counts = modules.map((m) => `${m.num} ${m.title}: ${m.lessons.length}`);
const total = modules.reduce((n, m) => n + m.lessons.length, 0);

// Lesson definitions: `Var={id:\`lesson-id\`,title:\`...\`,summary:\`...\``
const defRe = /=\{id:`([a-z0-9-]+)`,title:`([^`]+)`,summary:`([^`]*)`/g;
const defs = [...src.matchAll(defRe)].map((m) => ({
  id: m[1],
  title: m[2],
  summary: m[3],
  at: m.index ?? 0,
}));
// Keep the last definition of each id (helpers may repeat titles).
const byId = new Map(defs.map((d) => [d.id, d]));
const ordered = defs.filter((d, i) => defs.findIndex((x) => x.id === d.id) === i);
ordered.sort((a, b) => a.at - b.at);

function clean(s) {
  return s
    .replace(/<br\s*\/?>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const lessons = [];
for (let i = 0; i < ordered.length; i++) {
  const d = ordered[i];
  const block = src.slice(d.at, i + 1 < ordered.length ? ordered[i + 1].at : d.at + 30000);
  const stepRe = /\{short:`([^`]+)`,chapter:`([^`]+)`,title:`([^`]+)`,body:\[((?:`(?:[^`\\]|\\.)*`(?:,|\s)*)+)\]/g;
  const steps = [];
  for (const s of block.matchAll(stepRe)) {
    const bodies = [...s[4].matchAll(/`((?:[^`\\]|\\.)*)`/g)].map((b) => clean(b[1]));
    // Callout immediately after the body array.
    const after = block.slice((s.index ?? 0) + s[0].length, (s.index ?? 0) + s[0].length + 500);
    const call = after.match(/^,callout:\{kind:`([^`]+)`,text:`((?:[^`\\]|\\.)*)`\}/);
    steps.push({
      short: s[1],
      chapter: s[2],
      title: s[3],
      body: bodies,
      callout: call ? { kind: call[1], text: clean(call[2]) } : null,
    });
  }
  const summary = byId.get(d.id)?.summary ?? d.summary;
  lessons.push({ id: d.id, title: d.title, summary: clean(summary), steps });
}

const out = {
  counts,
  totalLessons: total,
  modules,
  extractedLessons: lessons.length,
  totalSteps: lessons.reduce((n, l) => n + l.steps.length, 0),
  lessons,
};
writeFileSync('.logs/reference-lessons.json', JSON.stringify(out, null, 2));
console.log(counts.join('\n'));
console.log(`TOTAL lessons in sidebar: ${total}`);
console.log(`Extracted lesson defs: ${lessons.length}, steps: ${out.totalSteps}`);
console.log(
  lessons
    .map((l) => `${l.id} (${l.steps.length}) ${l.title} — ${l.summary.slice(0, 80)}`)
    .join('\n'),
);
