import { randomUUID } from 'node:crypto';
import type { Catalog } from '@shared/catalog.model';
import type { Profile } from '@shared/profile.model';
import type { Database } from '../database/database.model.ts';
import type { JsonDatabase } from '../database/json-database.ts';
import { ConflictError, NotFoundError } from '../errors.ts';

export type ProfileDraft = Omit<Profile, 'id' | 'createdAt'>;

const sameName = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0;

export class ProfileRepository {
  private readonly database: JsonDatabase;

  constructor(database: JsonDatabase) {
    this.database = database;
  }

  async catalog(): Promise<Catalog> {
    return (await this.database.read()).catalog;
  }

  async list(): Promise<Profile[]> {
    return (await this.database.read()).profiles;
  }

  async get(id: string): Promise<{ profile: Profile; catalog: Catalog }> {
    const database = await this.database.read();
    return { profile: database.profiles[this.indexOf(database, id)], catalog: database.catalog };
  }

  create(name: string, build: (catalog: Catalog) => ProfileDraft): Promise<Profile> {
    return this.database.update((database) => {
      if (database.profiles.some((p) => sameName(p.name, name))) {
        throw new ConflictError('Ce nom est déjà utilisé');
      }
      const profile = {
        ...build(database.catalog),
        id: randomUUID(),
        createdAt: new Date().toISOString(),
      };
      database.profiles.push(profile);
      return profile;
    });
  }

  /** Applies `change` to the latest stored version, so concurrent edits are not lost. */
  update(id: string, change: (profile: Profile, catalog: Catalog) => Profile): Promise<Profile> {
    return this.database.update((database) => {
      const index = this.indexOf(database, id);
      database.profiles[index] = change(database.profiles[index], database.catalog);
      return database.profiles[index];
    });
  }

  remove(id: string): Promise<void> {
    return this.database.update((database) => {
      database.profiles.splice(this.indexOf(database, id), 1);
    });
  }

  private indexOf(database: Database, id: string): number {
    const index = database.profiles.findIndex((p) => p.id === id);
    if (index < 0) throw new NotFoundError('Profil introuvable');
    return index;
  }
}
