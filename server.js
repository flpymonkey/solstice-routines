const http = require('http');
const path = require('path');
const fs = require('fs');

const flavorEnv = (process.env.APP_FLAVOR || '').trim().toLowerCase();
const distDir = process.env.DIST_DIR
  ? path.resolve(__dirname, process.env.DIST_DIR)
  : flavorEnv && fs.existsSync(path.join(__dirname, 'dist', flavorEnv, 'index.html'))
    ? path.join(__dirname, 'dist', flavorEnv)
    : path.join(__dirname, 'dist');

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const DEFAULT_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FDE8D7"/><stop offset="100%" stop-color="#E99A73"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#g)"/><circle cx="32" cy="34" r="14" fill="#FFF7EC"/><path d="M0 44 Q20 34 40 42 T64 40 L64 64 L0 64 Z" fill="#B94E35"/></svg>`;

function loadBrandMeta() {
  try {
    const metaFile = path.join(distDir, 'brand-meta.json');
    if (fs.existsSync(metaFile)) {
      return JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    }
  } catch {
    // Fall back cleanly if brand-meta.json is absent.
  }
  return {
    id: flavorEnv || 'solstice',
    name: 'Solstice',
    faviconSvg: DEFAULT_FAVICON_SVG,
  };
}

const brandMeta = loadBrandMeta();
const FAVICON_SVG = brandMeta.faviconSvg || DEFAULT_FAVICON_SVG;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function sendFile(req, res, filePath, isHead) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl =
    ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable';

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const total = stats.size;
    const rangeHeader = req.headers.range;

    if (rangeHeader && typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
      const [startStr, endStr] = rangeHeader.replace(/^bytes=/, '').split('-');
      const start = startStr ? parseInt(startStr, 10) : 0;
      const end = endStr ? parseInt(endStr, 10) : total - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        res.end();
        return;
      }
      const clampedEnd = Math.min(end, total - 1);
      const chunkSize = clampedEnd - start + 1;

      res.writeHead(206, {
        'Content-Type': contentType,
        'Content-Range': `bytes ${start}-${clampedEnd}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Cache-Control': cacheControl,
        'X-Content-Type-Options': 'nosniff',
      });

      if (isHead) {
        res.end();
        return;
      }

      const stream = fs.createReadStream(filePath, { start, end: clampedEnd });
      stream.on('error', () => {
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
      stream.pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': total,
      'Accept-Ranges': 'bytes',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
    });

    if (isHead) {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500);
      }
      res.end();
    });
    stream.pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://localhost:${port}`);
  const pathname = decodeURIComponent(parsedUrl.pathname);
  const isHead = method === 'HEAD';

  if (pathname === '/health') {
    const body = JSON.stringify({
      ok: true,
      app: brandMeta.id,
      name: brandMeta.name,
    });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-cache',
    });
    res.end(isHead ? undefined : body);
    return;
  }

  if (pathname === '/favicon.ico') {
    res.writeHead(200, {
      'Content-Type': 'image/svg+xml',
      'Content-Length': Buffer.byteLength(FAVICON_SVG),
      'Cache-Control': 'public, max-age=86400',
    });
    res.end(isHead ? undefined : FAVICON_SVG);
    return;
  }

  // Safely resolve static assets within distDir.
  const normalizedRel = pathname.replace(/^\/+/, '');
  const candidate = path.resolve(distDir, normalizedRel);
  const isInsideDist =
    candidate === distDir || candidate.startsWith(distDir + path.sep);

  if (isInsideDist && normalizedRel.length > 0 && fs.existsSync(candidate)) {
    const stat = fs.statSync(candidate);
    if (stat.isFile()) {
      sendFile(req, res, candidate, isHead);
      return;
    }
  }

  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    const body = JSON.stringify({
      ok: false,
      error: 'Web bundle not found. Run npm run build:solstice or npm run build:selah first.',
    });
    res.writeHead(503, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
    });
    res.end(isHead ? undefined : body);
    return;
  }

  sendFile(req, res, indexPath, isHead);
});

server.listen(port, host, () => {
  console.log(`${brandMeta.name} web server listening at http://localhost:${port} (${distDir})`);
});
