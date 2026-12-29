import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const distDirectory = fileURLToPath(new URL('./dist/', import.meta.url));
const port = Number(process.env.PORT || 4173);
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

function respond(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...headers
  });
  response.end(body);
}

async function handleRequest(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    respond(response, 405, 'Method Not Allowed', {Allow: 'GET, HEAD'});
    return;
  }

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
    respond(response, 200, 'ok');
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
      : 'public, max-age=31536000, immutable',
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
