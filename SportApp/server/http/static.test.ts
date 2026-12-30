import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer, get } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createStaticHandler } from './static.ts';

test('stays up and inside the build folder on hostile addresses', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'sportapp-static-'));
  await writeFile(join(directory, 'index.html'), 'app');
  const server = createServer(createStaticHandler(directory));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  t.after(async () => {
    server.close();
    await rm(directory, { recursive: true, force: true });
  });

  const { port } = server.address() as AddressInfo;
  // http.get sends the path as written, unlike fetch which normalises it.
  const request = (path: string) =>
    new Promise<{ status?: number; body: string }>((done, fail) => {
      get({ host: '127.0.0.1', port, path, agent: false }, (response) => {
        let body = '';
        response.on('data', (chunk) => (body += chunk));
        response.on('end', () => done({ status: response.statusCode, body }));
      }).on('error', fail);
    });

  assert.equal((await request('/%E0%A4%A')).status, 400);
  assert.deepEqual(await request('/..%2f..%2fData.json'), { status: 200, body: 'app' });
});
