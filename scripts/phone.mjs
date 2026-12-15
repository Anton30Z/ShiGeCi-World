import { randomBytes } from 'node:crypto';
import express from 'express';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
// Keep the preview private to holders of this run's link. Never expose Docker or Postgres.
const key = randomBytes(24).toString('base64url');
const cookie = '__Host-shigeciPreview=' + randomBytes(24).toString('base64url');
let origin;
const guest = express();
guest.disable('x-powered-by');
guest.use((req, res, next) => {
  const reject = () => res.writeHead(404, { 'Cache-Control': 'no-store' }).end();
  if (!origin || 'https://' + req.headers.host !== origin) return reject();
  if (req.method === 'GET' && req.url === '/preview/' + key) {
    res.writeHead(303, {
      Location: '/', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
      'Set-Cookie': cookie + '; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=14400'
    }).end();
    return;
  }
  const cookies = (req.headers.cookie ?? '').split(/;\s*/);
  if (!cookies.includes(cookie)) return reject();
  next();
});
// Standalone, read-only guest build. No forwarding to the local app or database.
guest.get('/api/me', (_,res) => res.json({ user: null, freeLimit: 30 }));
guest.get('/api/social/config', (_,res) => res.json([]));
guest.use('/api', (_,res) => res.status(403).json({error:'Guest preview only'}));
guest.use(express.static(cwd + 'dist', {dotfiles:'deny'}));
const server = guest.listen(0, '127.0.0.1', () => {
  const child = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--protocol', 'http2',
    '--url', 'http://127.0.0.1:' + server.address().port], { windowsHide: true });
  let buffer = '';
  child.stderr.on('data', chunk => {
    buffer = (buffer + chunk).slice(-4096);
    const url = buffer.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (url && !origin) {
      origin = url[0];
      console.log('Mobile preview (4h): ' + origin + '/preview/' + key);
    }
    if (/ERR|failed to request/i.test(String(chunk))) console.error(String(chunk).trim());
  });
  const stop = () => { child.kill(); server.close(); server.closeAllConnections(); };
  child.on('error', error => { console.error(error.message); process.exit(1); });
  child.on('exit', code => process.exit(code ?? 0));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  setTimeout(stop, 4 * 60 * 60 * 1000).unref();
});
