import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {randomBytes, timingSafeEqual} from 'node:crypto';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const distDirectory = fileURLToPath(new URL('./dist/', import.meta.url));
const port = Number(process.env.PORT || 4173);
const sitePassword = process.env.SITE_PASSWORD;
const sessionCookieName = 'studyflow_session';
const sessionDurationMs = 12 * 60 * 60 * 1000;
const sessions = new Map();
const failedLogins = new Map();
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value: ${process.env.PORT}`);
}

if (!sitePassword) {
  throw new Error('SITE_PASSWORD must be set before the server can start.');
}

function respond(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...headers
  });
  response.end(body);
}

function loginPage(showError = false) {
  const error = showError ? '<p class="error" role="alert">Mật khẩu không chính xác. Vui lòng thử lại.</p>' : '';
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>Đăng nhập | StudyFlow</title>
  <style>
    *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:#f6f7fb;color:#20263a;font:15px Arial,sans-serif}
    main{width:min(100%,390px);padding:32px;background:#fff;border:1px solid #e9ebf2;border-radius:16px;box-shadow:0 12px 40px #263d7812}
    h1{margin:0 0 8px;font-size:23px}p{color:#727a90;line-height:1.5}.error{color:#bd3847}
    label{display:block;margin:22px 0 8px;font-weight:700;font-size:13px}input{width:100%;padding:12px;border:1px solid #dfe3ed;border-radius:9px;font:inherit}
    button{width:100%;margin-top:16px;padding:12px;border:0;border-radius:9px;background:#4c6fd7;color:white;font:700 14px Arial,sans-serif;cursor:pointer}
  </style>
</head>
<body>
  <main>
    <h1>StudyFlow</h1>
    <p>Nhập mật khẩu để tiếp tục vào khu vực ôn tập.</p>
    ${error}
    <form method="post" action="/auth">
      <label for="password">Mật khẩu</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
      <button type="submit">Vào học</button>
    </form>
  </main>
</body>
</html>`;
}

function getSessionToken(request) {
  const cookieHeader = request.headers.cookie || '';
  for (const cookie of cookieHeader.split(';')) {
    const separator = cookie.indexOf('=');
    if (separator < 0) continue;
    if (cookie.slice(0, separator).trim() === sessionCookieName) {
      return cookie.slice(separator + 1).trim();
    }
  }
  return null;
}

function hasValidSession(request) {
  const token = getSessionToken(request);
  if (!token) return false;
  const expiresAt = sessions.get(token);
  if (!expiresAt) return false;
  if (expiresAt <= Date.now()) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function passwordMatches(candidate) {
  const expected = Buffer.from(sitePassword);
  const supplied = Buffer.from(candidate);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

async function handleLogin(request, response) {
  if (request.method !== 'POST') {
    respond(response, 405, 'Method Not Allowed', {Allow: 'POST'});
    return;
  }

  if (!request.headers['content-type']?.startsWith('application/x-www-form-urlencoded')) {
    respond(response, 415, 'Unsupported Media Type');
    return;
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) {
      respond(response, 413, 'Request Entity Too Large');
      return;
    }
    chunks.push(chunk);
  }

  const ip = request.headers['x-real-ip'] || request.socket.remoteAddress;
  let failed = failedLogins.get(ip);
  if (!failed || failed.until <= Date.now()) failed = {count: 0, until: Date.now() + 15 * 60 * 1000};
  if (failed.count >= 10) {
    respond(response, 429, 'Sai mật khẩu quá nhiều lần. Thử lại sau 15 phút.');
    return;
  }

  const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
  if (!passwordMatches(form.get('password') || '')) {
    failedLogins.set(ip, {count: failed.count + 1, until: failed.until});
    const body = loginPage(true);
    response.writeHead(401, {
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(body),
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    });
    response.end(body);
    return;
  }

  failedLogins.delete(ip);
  const now = Date.now();
  for (const [token, expiresAt] of sessions) {
    if (expiresAt <= now) sessions.delete(token);
  }
  const token = randomBytes(32).toString('hex');
  sessions.set(token, now + sessionDurationMs);
  const secure = request.socket.encrypted || request.headers['x-forwarded-proto'] === 'https';
  const cookie = `${sessionCookieName}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionDurationMs / 1000}${secure ? '; Secure' : ''}`;
  response.writeHead(303, {
    'Cache-Control': 'no-store',
    Location: '/',
    'Set-Cookie': cookie
  });
  response.end();
}

async function handleRequest(request, response) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    respond(response, 400, 'Bad Request');
    return;
  }

  if (pathname.includes('\0')) {
    respond(response, 400, 'Bad Request');
    return;
  }

  if (pathname === '/health') {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      respond(response, 405, 'Method Not Allowed', {Allow: 'GET, HEAD'});
      return;
    }
    respond(response, 200, request.method === 'HEAD' ? '' : 'ok');
    return;
  }

  if (pathname === '/auth') {
    await handleLogin(request, response);
    return;
  }

  if (!hasValidSession(request)) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      respond(response, 401, 'Authentication Required', {'Cache-Control': 'no-store'});
      return;
    }
    const body = loginPage();
    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(body),
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    });
    response.end(request.method === 'HEAD' ? undefined : body);
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    respond(response, 405, 'Method Not Allowed', {Allow: 'GET, HEAD'});
    return;
  }

  let filePath = path.resolve(distDirectory, `.${pathname.replaceAll('/', path.sep)}`);
  const relativePath = path.relative(distDirectory, filePath);
  if (relativePath === '..' || relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath)) {
    respond(response, 404, 'Not Found');
    return;
  }

  let fileInfo;
  try {
    fileInfo = await stat(filePath);
    if (fileInfo.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      fileInfo = await stat(filePath);
    }
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') {
      console.error('Unable to read requested file:', error);
      respond(response, 500, 'Internal Server Error');
      return;
    }
  }

  if (!fileInfo?.isFile()) {
    if (request.headers.accept?.includes('text/html')) {
      filePath = path.join(distDirectory, 'index.html');
      try {
        fileInfo = await stat(filePath);
      } catch (error) {
        console.error('Built index.html is unavailable:', error);
        respond(response, 500, 'Internal Server Error');
        return;
      }
    } else {
      respond(response, 404, 'Not Found');
      return;
    }
  }

  response.writeHead(200, {
    'Content-Length': fileInfo.size,
    'Content-Type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': path.basename(filePath) === 'index.html'
      ? 'no-cache'
      : 'private, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff'
  });

  if (request.method === 'HEAD') {
    response.end();
    return;
  }

  const stream = createReadStream(filePath);
  stream.on('error', error => {
    console.error('Unable to stream requested file:', error);
    if (!response.headersSent) {
      respond(response, 500, 'Internal Server Error');
    } else {
      response.destroy(error);
    }
  });
  stream.pipe(response);
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch(error => {
    console.error('Unexpected request handler error:', error);
    if (!response.headersSent) {
      respond(response, 500, 'Internal Server Error');
    } else {
      response.destroy(error);
    }
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`StudyFlow is listening on 0.0.0.0:${port}`);
});
