import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const CONTENT_TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/** Serves the production build, falling back to index.html for application routes. */
export function createStaticHandler(directory: string) {
  const root = resolve(directory);

  async function serve(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    let file = join(root, decodeURIComponent(pathname));
    const found =
      file.startsWith(root + sep) &&
      (await stat(file).then(
        (s) => s.isFile(),
        () => false,
      ));
    if (!found) file = join(root, 'index.html');

    response.writeHead(200, {
      'Content-Type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
    });
    createReadStream(file)
      .on('error', () => response.destroy())
      .pipe(response);
  }

  return (request: IncomingMessage, response: ServerResponse) => {
    // A malformed address must not bring the server down.
    serve(request, response).catch(() => response.writeHead(400).end());
  };
}
