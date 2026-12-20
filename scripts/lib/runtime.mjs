import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const SKILL_ROOT = path.resolve(__dirname, '..', '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4'
};

export function findChromeExecutable() {
  if (process.env.CHROMIUM_PATH && fs.existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }

  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'
        ]
      : process.platform === 'darwin'
        ? [
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
            '/Applications/Chromium.app/Contents/MacOS/Chromium',
            '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
            '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'
          ]
        : [
            '/usr/bin/google-chrome',
            '/usr/bin/google-chrome-stable',
            '/usr/bin/chromium',
            '/usr/bin/chromium-browser'
          ];

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

export function findSystemFont() {
  const candidates =
    process.platform === 'win32'
      ? ['C:/Windows/Fonts/consola.ttf', 'C:/Windows/Fonts/arial.ttf', 'C:/Windows/Fonts/segoeui.ttf']
      : process.platform === 'darwin'
        ? ['/System/Library/Fonts/Menlo.ttc', '/System/Library/Fonts/Helvetica.ttc', '/Library/Fonts/Arial.ttf']
        : [
            '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',
            '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
            '/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf'
          ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function escapeFfmpegFontPath(fontPath) {
  if (!fontPath) return null;
  return fontPath.replace(/\\/g, '/').replace(/:/g, '\\:');
}

export function checkBinary(cmd, args = ['-version']) {
  const res = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true });
  if (res.error || res.status !== 0) return { ok: false, version: null };
  const firstLine = `${res.stdout || ''}${res.stderr || ''}`.split(/\r?\n/).find(Boolean) || 'ok';
  return { ok: true, version: firstLine.trim() };
}

export function fileSha256(filePath) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(1024 * 1024);
  try {
    let bytes = 0;
    while ((bytes = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, bytes));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

export function resolveSceneTarget(inputPath) {
  const abs = path.resolve(inputPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Scene path not found: ${abs}`);
  }
  const stat = fs.statSync(abs);
  if (stat.isDirectory()) {
    const html = ['index.html', 'scene.html'].map((f) => path.join(abs, f)).find((f) => fs.existsSync(f));
    if (!html) throw new Error(`No index.html or scene.html found in ${abs}`);
    return { projectDir: abs, sceneFile: path.basename(html), fullPath: html };
  }
  return { projectDir: path.dirname(abs), sceneFile: path.basename(abs), fullPath: abs };
}

function safeJoin(root, rel) {
  const clean = decodeURIComponent(rel).replace(/^\/+/, '');
  const resolved = path.resolve(root, clean);
  const relBack = path.relative(root, resolved);
  if (relBack.startsWith('..') || path.isAbsolute(relBack)) return null;
  return resolved;
}

export async function startStaticServer(projectDir, skillRoot = SKILL_ROOT) {
  const kitRoot = path.join(skillRoot, 'kit');
  const gsapRoot = path.join(skillRoot, 'node_modules', 'gsap', 'dist');

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    let filePath = null;

    if (urlPath.startsWith('/kit/')) {
      filePath = safeJoin(kitRoot, urlPath.slice('/kit/'.length));
    } else if (urlPath.startsWith('/vendor/gsap/')) {
      filePath = safeJoin(gsapRoot, urlPath.slice('/vendor/gsap/'.length));
    } else {
      const target = urlPath === '/' ? 'index.html' : urlPath;
      filePath = safeJoin(projectDir, target);
    }

    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const addr = server.address();
  return {
    port: addr.port,
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve());
        if (typeof server.closeAllConnections === 'function') {
          server.closeAllConnections();
        }
      })
  };
}

export function parseCliArgs(argv, boolFlags = []) {
  const bools = new Set(boolFlags);
  const opts = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      if (key.includes('=')) {
        const [k, ...rest] = key.split('=');
        opts[k] = rest.join('=');
      } else if (bools.has(key)) {
        opts[key] = true;
      } else {
        opts[key] = argv[++i];
      }
    } else {
      pos.push(token);
    }
  }
  return { opts, pos };
}
