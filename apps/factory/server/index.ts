import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { createFactoryHandler } from './handler.ts';

const DEFAULT_PORT = 8788;
const port = Number(process.env.FACTORY_API_PORT || DEFAULT_PORT);
const appsRoot = resolve(
  process.env.FACTORY_APPS_DIR || resolve(import.meta.dirname, '..', '..', '..'),
);
const handleRequest = createFactoryHandler({ appsRoot });

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;

  const response = await handleRequest({
    method: req.method ?? 'GET',
    path: `${url.pathname}${url.search}`,
    origin,
  });

  res.writeHead(response.status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(response.body));
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Factory API listening on http://127.0.0.1:${port} (appsRoot: ${appsRoot})`);
});
