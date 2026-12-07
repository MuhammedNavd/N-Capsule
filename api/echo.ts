import type { IncomingMessage, ServerResponse } from 'node:http';
import { ALL_LESSONS } from '../src/data/lessons';

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  res.statusCode = 200;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ lessons: ALL_LESSONS.length }));
}
