// Serves the built web version for the browser tests.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.wav': 'audio/wav' };

export async function serve({ pictureDelay = 0 } = {}) {
  const server = createServer(async (req, res) => {
    const name = req.url === '/' ? '/index.html' : decodeURIComponent(req.url.split('?')[0]);
    try {
      const body = await readFile(path.join(process.env.SITE ?? 'dist', path.normalize(name)));
      if (name.endsWith('.webp')) await new Promise(r => setTimeout(r, pictureDelay));
      res.writeHead(200, { 'content-type': TYPES[path.extname(name)] ?? 'application/octet-stream', 'cache-control': 'max-age=3600' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}
