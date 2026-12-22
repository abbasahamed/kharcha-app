// Serves dist/ on this computer for testing: node scripts/serve-web.mjs [port]
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.css': 'text/css', '.svg': 'image/svg+xml' };
const port = Number(process.argv[2]) || 4173;
createServer((req, res) => {
  let f = join('dist', normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!existsSync(f) || statSync(f).isDirectory()) f = 'dist/index.html';
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  createReadStream(f).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
