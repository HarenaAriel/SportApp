import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import type { Profile } from '@shared/profile.model';
import { createApp } from '../src/app.ts';

const BODY = {
  sex: 'female',
  age: 30,
  heightCm: 165,
  weightKg: 70,
  waistCm: 80,
  activityLevel: 'light',
  experience: 'beginner',
};
const GOAL = { goalId: 'lose-fat', targetWeightKg: 62, startDate: '2027-01-04' };
const newProfile = (name: string) => ({ name, body: BODY, goal: GOAL, date: '2027-01-04' });

let directory: string;
let dataFile: string;
let server: Server;
let port: number;

before(async () => {
  directory = await mkdtemp(join(tmpdir(), 'sportapp-'));
  dataFile = join(directory, 'Data.json');
  const data = JSON.parse(await readFile(new URL('../../Data.json', import.meta.url), 'utf8'));
  await writeFile(dataFile, JSON.stringify({ ...data, profiles: [] }));
  await writeFile(join(directory, 'index.html'), 'app');

  server = createApp({ dataFile, staticDir: directory }).listen(0, '127.0.0.1');
  await new Promise((done) => server.once('listening', done));
  port = (server.address() as AddressInfo).port;
});

after(async () => {
  server.close();
  await rm(directory, { recursive: true, force: true });
});

// node:http sends paths and headers as written, unlike fetch which normalises them.
function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  return new Promise<{ status?: number; text: string }>((done, fail) => {
    const request = httpRequest(
      { host: '127.0.0.1', port, method, path, agent: false, headers },
      (response) => {
        let text = '';
        response.on('data', (chunk) => (text += chunk));
        response.on('end', () => done({ status: response.statusCode, text }));
      },
    );
    request.on('error', fail);
    if (body !== undefined && !headers['content-type']) {
      request.setHeader('content-type', 'application/json');
    }
    request.end(body === undefined ? undefined : JSON.stringify(body));
  });
}

test('creates a profile with a program computed by the server', async () => {
  const response = await call('POST', '/api/profiles', newProfile('Ana'));
  const profile: Profile = JSON.parse(response.text);

  assert.equal(response.status, 201);
  assert.ok(profile.plan.durationWeeks >= 8);
  assert.equal(profile.measurements.length, 1);
  assert.equal((await call('POST', '/api/profiles', newProfile('ana'))).status, 409);
});

test('keeps both changes when two edits arrive together', async () => {
  const { id, plan } = JSON.parse(
    (await call('POST', '/api/profiles', newProfile('Ben'))).text,
  ) as Profile;
  const session = `/api/profiles/${id}/sessions/2027-01-04/${plan.sessions[0].id}`;

  await Promise.all([
    call('PATCH', session, { done: true }),
    call('PATCH', session, { loads: { 'db-squat': 12 } }),
    call('PUT', `/api/profiles/${id}/measurements/2027-01-10`, { weightKg: 69, waistCm: null }),
  ]);

  const saved = JSON.parse(await readFile(dataFile, 'utf8')).profiles.find(
    (p: Profile) => p.id === id,
  );
  assert.deepEqual(saved.sessionLogs, [
    { date: '2027-01-04', sessionId: plan.sessions[0].id, done: true, loads: { 'db-squat': 12 } },
  ]);
  assert.equal(saved.measurements.length, 2);
});

test('refuses invalid or unsafe requests', async () => {
  const unsafeGoal = { ...newProfile('Cleo'), goal: { ...GOAL, targetWeightKg: 40 } };
  assert.equal((await call('POST', '/api/profiles', unsafeGoal)).status, 400);
  assert.equal((await call('POST', '/api/profiles', { name: 'x' })).status, 400);
  const plain = await call('POST', '/api/profiles', {}, { 'content-type': 'text/plain' });
  assert.equal(plain.status, 415);
  const foreign = await call('GET', '/api/profiles', undefined, { host: 'evil.example' });
  assert.equal(foreign.status, 403);
  assert.equal((await call('GET', '/api/unknown')).status, 404);
});

test('serves the app without leaving the build folder or crashing', async () => {
  for (const path of ['/programme', '/%E0%A4%A', '/..%2f..%2fData.json']) {
    assert.deepEqual(await call('GET', path), { status: 200, text: 'app' }, path);
  }
});
