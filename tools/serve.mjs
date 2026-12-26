// Local server for Animated Messages. Only this computer can reach it.
// It also does the one thing a web page may not do itself: put a GIF *file* on the Windows clipboard.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { createReadStream, promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
const port = Number(process.env.PORT) || 8280;
const dry = process.env.NO_CLIPBOARD === '1';          // for tests: do everything except touch the clipboard
const outbox = path.join(os.tmpdir(), 'animated-messages');
const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };
const MAX = 30 * 1024 * 1024;

async function tidy() {                                 // old copies of ours only, after a day
  for (const f of await fs.readdir(outbox).catch(() => [])) {
    if (!/^message-\d+\.(gif|mp4)$/.test(f)) continue;
    const p = path.join(outbox, f), st = await fs.stat(p).catch(() => null);
    if (st && Date.now() - st.mtimeMs > 864e5) await fs.unlink(p).catch(() => {});
  }
}

async function copy(req, res) {
  // Other websites open in the browser must not be able to use this.
  if (!hosts.has((req.headers.origin || '').replace(/^http:\/\//, ''))) return res.writeHead(403).end();
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > MAX) return res.writeHead(413).end(); chunks.push(c); }
  const body = Buffer.concat(chunks);
  const ext = body.subarray(0, 6).toString('latin1') === 'GIF89a' ? 'gif' : body.subarray(4, 8).toString('latin1') === 'ftyp' ? 'mp4' : null;
  if (!ext) return res.writeHead(415).end();
  await fs.mkdir(outbox, { recursive: true }); await tidy();
  const file = path.join(outbox, `message-${Date.now()}.${ext}`);
  await fs.writeFile(file, body);
  const done = (err) => res.writeHead(err ? 500 : 200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ ok: !err, file: dry ? file : undefined }));
  if (dry) return done();
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', 'Set-Clipboard -LiteralPath $env:AM_FILE -ErrorAction Stop'],
    { env: { ...process.env, AM_FILE: file }, windowsHide: true, timeout: 15000 }, done);
}

http.createServer(async (req, res) => {
  try {
    if (!hosts.has(req.headers.host)) return res.writeHead(403).end();
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/api/copy') {
      if (req.method === 'GET') return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ copy: process.platform === 'win32' }));
      if (req.method === 'POST') return await copy(req, res);
    }
    if (req.method !== 'GET') return res.writeHead(405).end();
    let rel = decodeURIComponent(url.pathname); if (rel.endsWith('/')) rel += 'index.html';
    const file = path.normalize(path.join(root, rel));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    const st = await fs.stat(file); if (!st.isFile()) throw 0;
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    createReadStream(file).pipe(res);
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
}).listen(port, '127.0.0.1', () => console.log(`Animated Messages is running at http://localhost:${port}`));
