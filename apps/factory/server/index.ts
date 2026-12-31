import { createServer, type IncomingMessage } from 'node:http';
import { resolve } from 'node:path';
import { createFactoryHandler } from './handler.ts';
import { isAllowedLocalHost } from './security.ts';

const DEFAULT_PORT = 8788;
const MAX_BODY_BYTES = 32_768;
const RUN_STREAM_ROUTE = /^\/api\/runs\/([^/]+)\/stream$/;

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let overflow = false;

    req.on('data', (chunk: Buffer) => {
      if (overflow) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES + 1) {
        overflow = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (overflow) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        return;
      }
      resolveBody(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

const port = Number(process.env.FACTORY_API_PORT || DEFAULT_PORT);
// apps/factory/server -> 4 levels up reaches the sibling folder of arctic-ai-platform (e.g. ../event-calendar)
const appsRoot = resolve(
  process.env.FACTORY_APPS_DIR || resolve(import.meta.dirname, '..', '..', '..', '..'),
);
const handleRequest = createFactoryHandler({ appsRoot });

const server = createServer(async (req, res) => {
  try {
    const host = typeof req.headers.host === 'string' ? req.headers.host : undefined;
    if (!isAllowedLocalHost(host)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Forbidden: non-local Host header.' }));
      return;
    }

    const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;

    const streamMatch = url.pathname.match(RUN_STREAM_ROUTE);
    if (streamMatch && req.method === 'GET') {
      let runId = '';
      try {
        runId = decodeURIComponent(streamMatch[1] ?? '');
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid run identifier.' }));
        return;
      }

      const existing = handleRequest.runner.getRun(runId);
      if (!existing) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Run not found.' }));
        return;
      }

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.flushHeaders();

      if (existing.logs) {
        res.write(`data: ${JSON.stringify({ type: 'log', chunk: existing.logs })}\n\n`);
      }
      if (existing.status !== 'running') {
        res.write(
          `data: ${JSON.stringify({
            type: 'done',
            status: existing.status,
            exitCode: existing.exitCode ?? 0,
            durationMs: existing.durationMs ?? 0,
          })}\n\n`,
        );
        res.end();
        return;
      }

      const safeWrite = (payload: string) => {
        if (!res.destroyed && !res.writableEnded) {
          res.write(payload);
        }
      };

      const heartbeat = setInterval(() => {
        safeWrite(': heartbeat\n\n');
      }, 15_000);

      const cleanup = () => {
        clearInterval(heartbeat);
        unsubscribe();
      };

      const unsubscribe = handleRequest.runner.subscribe(runId, (event) => {
        safeWrite(`data: ${JSON.stringify(event)}\n\n`);
        if (event.type === 'done') {
          cleanup();
          if (!res.writableEnded) {
            res.end();
          }
        }
      });
      res.on('close', cleanup);
      return;
    }

    let body = '';
    if (req.method === 'POST' || req.method === 'PATCH') {
      try {
        body = await readBody(req);
      } catch (err) {
        const tooLarge = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE';
        res.writeHead(tooLarge ? 413 : 400, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: tooLarge ? 'Request payload too large.' : 'Failed to read request body.',
          }),
        );
        return;
      }
    }

    const response = await handleRequest({
      method: req.method ?? 'GET',
      path: `${url.pathname}${url.search}`,
      origin,
      host,
      body,
    });

    res.writeHead(response.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(response.body));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected Factory API error.';
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: message }));
    } else if (!res.writableEnded) {
      res.end();
    }
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Factory API listening on http://127.0.0.1:${port} (appsRoot: ${appsRoot})`);
});
