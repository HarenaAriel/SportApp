import { randomUUID } from 'node:crypto';
import type { Database } from '../../src/app/core/models/database.model.ts';
import type { NewProfile, Profile } from '../../src/app/core/models/profile.model.ts';
import { HttpError } from '../http/http-error.ts';
import type { JsonDatabase } from './json-database.ts';

const sameName = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0;

export class ProfileRepository {
  private readonly database: JsonDatabase;

  constructor(database: JsonDatabase) {
    this.database = database;
  }

  async list(): Promise<Profile[]> {
    return (await this.database.read()).profiles;
  }

  create(profile: NewProfile): Promise<Profile> {
    return this.database.update((database) => {
      this.assertNameAvailable(database, profile.name);
      const created = { ...profile, id: randomUUID(), createdAt: new Date().toISOString() };
      database.profiles.push(created);
      return created;
    });
  }

  replace(id: string, profile: Profile): Promise<Profile> {
    return this.database.update((database) => {
      const index = this.indexOf(database, id);
      this.assertNameAvailable(database, profile.name, id);
      const saved = { ...profile, id, createdAt: database.profiles[index].createdAt };
      database.profiles[index] = saved;
      return saved;
    });
  }

  remove(id: string): Promise<void> {
    return this.database.update((database) => {
      database.profiles.splice(this.indexOf(database, id), 1);
    });
  }

  private indexOf(database: Database, id: string): number {
    const index = database.profiles.findIndex((p) => p.id === id);
    if (index < 0) throw new HttpError(404, 'Profil introuvable');
    return index;
  }

  private assertNameAvailable(database: Database, name: string, ownId?: string): void {
    if (database.profiles.some((p) => p.id !== ownId && sameName(p.name, name))) {
      throw new HttpError(409, 'Ce nom est déjà utilisé');
    }
  }
}
