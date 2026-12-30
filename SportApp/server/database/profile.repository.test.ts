import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import type { NewProfile } from '../../src/app/core/models/profile.model.ts';
import { JsonDatabase } from './json-database.ts';
import { ProfileRepository } from './profile.repository.ts';

let directory: string;
let file: string;
let repository: ProfileRepository;

const profile = (name: string) => ({ name, measurements: [], sessionLogs: [] }) as unknown as NewProfile;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'sportapp-'));
  file = join(directory, 'Data.json');
  await writeFile(file, JSON.stringify({ version: 1, catalog: { safety: 'x' }, profiles: [] }));
  repository = new ProfileRepository(new JsonDatabase(file));
});

afterEach(() => rm(directory, { recursive: true, force: true }));

test('keeps every profile when writes happen at the same time', async () => {
  await Promise.all(['Ana', 'Ben', 'Chloé'].map((name) => repository.create(profile(name))));

  const saved = JSON.parse(await readFile(file, 'utf8'));
  assert.deepEqual(
    saved.profiles.map((p: { name: string }) => p.name),
    ['Ana', 'Ben', 'Chloé'],
  );
  assert.equal(saved.catalog.safety, 'x');
});

test('rejects a duplicate name without touching the file', async () => {
  await repository.create(profile('Ana'));
  const before = await readFile(file, 'utf8');

  await assert.rejects(repository.create(profile('ana')), { status: 409 });
  assert.equal(await readFile(file, 'utf8'), before);
});

test('updates and removes a profile', async () => {
  const created = await repository.create(profile('Ana'));
  await repository.replace(created.id, { ...created, name: 'Anna' });
  assert.equal((await repository.list())[0].name, 'Anna');

  await repository.remove(created.id);
  assert.deepEqual(await repository.list(), []);
  await assert.rejects(repository.remove(created.id), { status: 404 });
});

test('never overwrites an unreadable database', async () => {
  await writeFile(file, 'not json');
  await assert.rejects(repository.create(profile('Ana')));
  assert.equal(await readFile(file, 'utf8'), 'not json');
});
