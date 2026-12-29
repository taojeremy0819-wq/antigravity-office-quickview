import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, posix, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PUBLIC_DIR = join(__dirname, 'public');
const VENDOR_DIR = join(__dirname, 'vendor');

const ALLOWED_EXTENSIONS = new Set(['.docx', '.xlsx', '.xls', '.csv', '.tsv', '.pptx', '.pdf']);
const MAX_FILE_BYTES = 64 * 1024 * 1024;
const MAX_RECENT_FILES = 20;
const MAX_SCAN_DEPTH = 4;
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.hg',
  '.svn',
  '__pycache__',
  '.venv',
  'venv',
  'dist',
  'build',
  '.cache',
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.properties': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

class HttpError extends Error {
  constructor(status, message, code = 'INTERNAL_ERROR', detail = '') {
    super(message);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

function makeResponse(ResponseClass, body, { contentType = 'text/plain; charset=utf-8', status = 200, headers = {} } = {}) {
  return new ResponseClass(body, {
    contentType,
    status,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  });
}

function jsonResponse(ResponseClass, data, status = 200) {
  return makeResponse(ResponseClass, JSON.stringify(data), {
    contentType: 'application/json; charset=utf-8',
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

/**
 * 将 file:// URI 或本地绝对路径解析并校验为只读白名单文档路径。
 * 允许任意本地目录（不强限当前工作区），仅限制格式、文件类型与体积。
 */
export function resolveAllowedDocPath(rawInput) {
  let raw = String(rawInput ?? '').trim();
  if (!raw) throw new HttpError(400, 'File path cannot be empty.', 'EMPTY_PATH');
  if (raw.includes('\0')) throw new HttpError(400, 'File path contains illegal characters.', 'ILLEGAL_PATH');

  if (/^file:/i.test(raw)) {
    let normalized = raw;
    if (/^file:\/{1,2}(?:[a-zA-Z]:|[a-zA-Z]%3A)/i.test(normalized)) {
      normalized = normalized.replace(/^file:\/{1,2}/i, 'file:///');
    } else if (/^file:[^/]/i.test(normalized)) {
      normalized = normalized.replace(/^file:/i, 'file:///');
    }
    try {
      raw = fileURLToPath(normalized);
    } catch {
      throw new HttpError(400, 'Unable to parse file:// URI.', 'INVALID_FILE_URI');
    }
  }

  // Block Windows device paths (\\.\ or \\?\)
  if (/^\\\\[.?]\\/.test(raw)) {
    throw new HttpError(403, 'Access to system device paths is forbidden.', 'DEVICE_PATH_FORBIDDEN');
  }

  if (!isAbsolute(raw)) {
    throw new HttpError(400, 'Please enter a full absolute local path.', 'RELATIVE_PATH');
  }

  const fullPath = resolve(raw);
  const ext = extname(fullPath).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new HttpError(403, `Unsupported file format (${ext || 'no extension'}). Only Word, Excel, PPT, and PDF are supported.`, 'UNSUPPORTED_FORMAT', ext || '');
  }

  let st;
  try {
    st = statSync(fullPath);
  } catch (err) {
    if (err?.code === 'ENOENT' || err?.code === 'ENOTDIR') {
      throw new HttpError(404, `File not found: ${fullPath}`, 'NOT_FOUND', fullPath);
    }
    if (err?.code === 'EACCES' || err?.code === 'EPERM') {
      throw new HttpError(403, `Permission denied: ${fullPath}`, 'NO_PERMISSION', fullPath);
    }
    throw new HttpError(500, `Unable to read file metadata: ${err?.message || err}`, 'STAT_FAILED', String(err?.message || err));
  }

  if (!st.isFile()) {
    throw new HttpError(400, 'Target path is not a regular file.', 'NOT_A_FILE');
  }
  if (st.size > MAX_FILE_BYTES) {
    const mb = (st.size / (1024 * 1024)).toFixed(1);
    throw new HttpError(413, `File is too large (${mb} MB). Preview limit is 64 MB.`, 'FILE_TOO_LARGE', mb);
  }

  return {
    path: fullPath,
    name: basename(fullPath),
    ext,
    size: st.size,
    mtimeMs: Math.trunc(st.mtimeMs),
  };
}

function collectRecentFiles(workspaceUris = []) {
  const roots = [];
  const seenRoots = new Set();

  const addRoot = (candidate) => {
    if (typeof candidate !== 'string' || !candidate.trim()) return;
    let dir = candidate.trim();
    if (/^file:/i.test(dir)) {
      try {
        dir = fileURLToPath(dir);
      } catch {
        return;
      }
    }
    if (!isAbsolute(dir)) return;
    const resolved = resolve(dir);
    const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
    if (seenRoots.has(key)) return;
    try {
      if (!statSync(resolved).isDirectory()) return;
    } catch {
      return;
    }
    seenRoots.add(key);
    roots.push(resolved);
  };

  if (Array.isArray(workspaceUris)) {
    for (const uri of workspaceUris) addRoot(uri);
  }
  addRoot(join(homedir(), '.gemini', 'antigravity', 'scratch'));

  const results = [];
  const seenFiles = new Set();

  const walk = (rootDir, currentDir, depth) => {
    if (depth > MAX_SCAN_DEPTH) return;
    let entries;
    try {
      entries = readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith('~$') || entry.name.startsWith('.~')) continue;
      if (entry.isSymbolicLink()) continue;
      const full = join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walk(rootDir, full, depth + 1);
        continue;
      }
      if (!entry.isFile()) continue;
      const ext = extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) continue;
      const key = process.platform === 'win32' ? full.toLowerCase() : full;
      if (seenFiles.has(key)) continue;
      try {
        const st = statSync(full);
        if (!st.isFile() || st.size > MAX_FILE_BYTES) continue;
        seenFiles.add(key);
        results.push({
          path: full,
          name: entry.name,
          ext,
          size: st.size,
          mtimeMs: Math.trunc(st.mtimeMs),
          dirLabel: basename(dirname(full)) || dirname(full),
        });
      } catch {
        // 忽略无权限或瞬时被删除的文件
      }
    }
  };

  for (const rootDir of roots) walk(rootDir, rootDir, 0);
  results.sort((a, b) => b.mtimeMs - a.mtimeMs || a.name.localeCompare(b.name));
  return results.slice(0, MAX_RECENT_FILES);
}

function registerStaticDir(app, ResponseClass, rootDir, urlPrefix, cacheControl) {
  if (!existsSync(rootDir)) return;
  const walk = (dir, relPosix) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      const nextRel = relPosix ? posix.join(relPosix, entry.name) : entry.name;
      if (entry.isDirectory()) {
        walk(full, nextRel);
      } else if (entry.isFile()) {
        const route = `${urlPrefix}/${nextRel}`;
        const ext = extname(entry.name).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        app.page(route, () => {
          try {
            const buf = readFileSync(full);
            return makeResponse(ResponseClass, buf, {
              contentType,
              status: 200,
              headers: {
                'Cache-Control': cacheControl,
                'Content-Length': String(buf.length),
              },
            });
          } catch {
            return makeResponse(ResponseClass, 'Asset not found', {
              contentType: 'text/plain; charset=utf-8',
              status: 404,
              headers: { 'Cache-Control': 'no-store' },
            });
          }
        });
      }
    }
  };
  walk(rootDir, '');
}

function registerRoutes(app, ResponseClass) {
  const indexHtmlPath = join(PUBLIC_DIR, 'index.html');
  app.page('/', () => {
    const html = readFileSync(indexHtmlPath);
    return makeResponse(ResponseClass, html, {
      contentType: 'text/html; charset=utf-8',
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  });

  registerStaticDir(app, ResponseClass, PUBLIC_DIR, '', 'no-store');
  registerStaticDir(app, ResponseClass, VENDOR_DIR, '/vendor', 'public, max-age=3600');

  app.api('/api/file-info', (data) => {
    try {
      const info = resolveAllowedDocPath(data?.path);
      return jsonResponse(ResponseClass, info, 200);
    } catch (err) {
      return jsonResponse(ResponseClass, { error: err?.message || 'Failed to read file metadata.', code: err?.code || 'INTERNAL_ERROR', detail: err?.detail || '' }, err?.status || 500);
    }
  }, 'POST');

  app.api('/api/file-raw', (data) => {
    try {
      const info = resolveAllowedDocPath(data?.path);
      const buf = readFileSync(info.path);
      return makeResponse(ResponseClass, buf, {
        contentType: 'application/octet-stream',
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
          'Content-Length': String(buf.length),
        },
      });
    } catch (err) {
      return jsonResponse(ResponseClass, { error: err?.message || 'Failed to read file contents.', code: err?.code || 'INTERNAL_ERROR', detail: err?.detail || '' }, err?.status || 500);
    }
  }, 'POST');

  app.api('/api/recent', (data) => {
    try {
      const files = collectRecentFiles(data?.workspaceUris);
      return jsonResponse(ResponseClass, { files }, 200);
    } catch (err) {
      return jsonResponse(ResponseClass, { error: err?.message || 'Failed to scan recent files.', code: 'SCAN_FAILED', detail: '' }, 500);
    }
  }, 'POST');
}

async function runSelfTest() {
  class TestResponse {
    constructor(body, { contentType = 'text/plain', status = 200, headers = {} } = {}) {
      this.body = body;
      this.contentType = contentType;
      this.status = status;
      this.headers = headers;
    }
  }

  const TOKEN = 'selftest-token';
  const pages = new Map();
  const apis = new Map();
  const mockApp = {
    page(p, h) { pages.set(p, h); },
    api(p, h, m = 'POST') {
      if (!apis.has(p)) apis.set(p, new Map());
      apis.get(p).set(m.toUpperCase(), h);
    },
  };

  registerRoutes(mockApp, TestResponse);

  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (req.method === 'GET' && pages.has(url.pathname)) {
      const out = pages.get(url.pathname)();
      res.writeHead(out.status || 200, { 'Content-Type': out.contentType, ...out.headers });
      res.end(out.body);
      return;
    }
    if (req.method !== 'GET' && req.headers['x-sidecar-token'] !== TOKEN) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'unauthorized' }));
      return;
    }
    const handler = apis.get(url.pathname)?.get(req.method);
    if (!handler) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', async () => {
      const data = body ? JSON.parse(body) : {};
      const out = await handler(data);
      res.writeHead(out.status || 200, { 'Content-Type': out.contentType, ...out.headers });
      res.end(out.body);
    });
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const authHeaders = { 'Content-Type': 'application/json', 'X-Sidecar-Token': TOKEN };

  try {
    const cmapRoute = [...pages.keys()].find((k) => k.startsWith('/vendor/pdfjs/cmaps/'));
    assert.ok(cmapRoute, '缺少 PDF.js cmaps 静态路由');

    const staticRoutes = [
      '/',
      '/app.js',
      '/styles.css',
      '/pptx-renderer.js',
      '/vendor/jszip.min.js',
      '/vendor/docx-preview.min.js',
      '/vendor/xlsx.full.min.js',
      '/vendor/pdfjs/pdf.min.js',
      '/vendor/pdfjs/pdf.worker.min.js',
      cmapRoute,
    ];
    for (const route of staticRoutes) {
      const r = await fetch(`${base}${route}`);
      assert.equal(r.status, 200, `静态资源返回异常: ${route} -> ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      assert.ok(buf.length > 0, `静态资源为空: ${route}`);
    }
    console.log(`STATIC_OK (${staticRoutes.length} routes, sample cmap=${cmapRoute})`);

    // 无 token 访问 API 必须 401
    const rUnauth = await fetch(`${base}/api/file-info`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: join(__dirname, '..', '..', 'plugin.json') }),
    });
    assert.equal(rUnauth.status, 401, `预期 401，实际 ${rUnauth.status}`);
    console.log('AUTH_401_OK');

    // 非白名单后缀必须 403
    const rForbidden = await fetch(`${base}/api/file-info`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ path: join(__dirname, '..', '..', 'plugin.json') }),
    });
    assert.equal(rForbidden.status, 403, `预期 403，实际 ${rForbidden.status}`);
    console.log('WHITELIST_403_OK');

    // 创建临时虚拟测试文件验证读取与 recent 扫描（不包含任何真实用户文件）
    const tmpTestDir = mkdtempSync(join(tmpdir(), 'office-quickview-selftest-'));
    try {
      const sampleDocx = join(tmpTestDir, 'sample.docx');
      const fakeDocxBuf = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('office-quickview-selftest-docx')]);
      writeFileSync(sampleDocx, fakeDocxBuf);

      const sampleCsv = join(tmpTestDir, 'sample.csv');
      const fakeCsvBuf = Buffer.from('名称,数量\n示例A,10\n示例B,20\n', 'utf8');
      writeFileSync(sampleCsv, fakeCsvBuf);

      const rInfo = await fetch(`${base}/api/file-info`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ path: sampleDocx }),
      });
      assert.equal(rInfo.status, 200, `file-info 预期 200，实际 ${rInfo.status}`);
      const info = await rInfo.json();
      assert.equal(info.size, fakeDocxBuf.length);
      assert.equal(info.ext, '.docx');

      const rRaw = await fetch(`${base}/api/file-raw`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ path: pathToFileURL(sampleDocx).href }),
      });
      assert.equal(rRaw.status, 200, `file-raw 预期 200，实际 ${rRaw.status}`);
      const rawBuf = Buffer.from(await rRaw.arrayBuffer());
      assert.equal(rawBuf.length, fakeDocxBuf.length);

      const rCsvRaw = await fetch(`${base}/api/file-raw`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ path: sampleCsv }),
      });
      assert.equal(rCsvRaw.status, 200, `csv file-raw 预期 200，实际 ${rCsvRaw.status}`);
      const csvBuf = Buffer.from(await rCsvRaw.arrayBuffer());
      assert.equal(csvBuf.length, fakeCsvBuf.length);
      console.log(`DOCX_CSV_OK (docxBytes=${rawBuf.length}, csvBytes=${csvBuf.length})`);

      // 验证 recent 接口
      const rRecent = await fetch(`${base}/api/recent`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ workspaceUris: [pathToFileURL(tmpTestDir).href] }),
      });
      assert.equal(rRecent.status, 200);
      const recentData = await rRecent.json();
      assert.ok(Array.isArray(recentData.files), 'recent 应返回数组');
      const matched = recentData.files.filter((f) => f.name === 'sample.docx' || f.name === 'sample.csv');
      assert.equal(matched.length, 2, `recent 应扫出 2 个临时测试文件，实际 ${matched.length}`);
      console.log(`RECENT_OK (matched=${matched.length}, total=${recentData.files.length})`);
    } finally {
      rmSync(tmpTestDir, { recursive: true, force: true });
    }

    console.log('ALL_SELF_TESTS_PASSED');
  } finally {
    await new Promise((r) => server.close(r));
  }
}

if (process.argv.includes('--self-test')) {
  runSelfTest().catch((err) => {
    console.error('SELF_TEST_FAILED:', err);
    process.exit(1);
  });
} else {
  const { SidecarApp, Response } = await import('sidecar_sdk');
  const app = new SidecarApp();
  registerRoutes(app, Response);
  await app.run();
}
