import { readFile, rename, writeFile } from 'node:fs/promises';
import type { Database } from '../../src/app/core/models/database.model.ts';

const RENAME_ATTEMPTS = 8;

/**
 * File access to Data.json. Every read comes from disk, and writes are applied one at a time
 * through a temporary file, so a failed write never leaves a half-written database.
 */
export class JsonDatabase {
  private readonly file: string;
  private pending: Promise<unknown> = Promise.resolve();

  constructor(file: string) {
    this.file = file;
  }

  async read(): Promise<Database> {
    return JSON.parse(await readFile(this.file, 'utf8')) as Database;
  }

  /** Runs `change` on the latest content and saves it. Nothing is written if it throws. */
  update<T>(change: (database: Database) => T): Promise<T> {
    const result = this.pending.then(async () => {
      const database = await this.read();
      const value = change(database);
      await this.write(database);
      return value;
    });
    this.pending = result.catch(() => undefined);
    return result;
  }

  private async write(database: Database): Promise<void> {
    const temporary = `${this.file}.tmp`;
    await writeFile(temporary, `${JSON.stringify(database, null, 2)}\n`);

    // Sync tools such as OneDrive or antivirus scanners can lock the target for a moment.
    for (let attempt = 1; ; attempt++) {
      try {
        return await rename(temporary, this.file);
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (attempt === RENAME_ATTEMPTS || (code !== 'EPERM' && code !== 'EBUSY')) throw error;
        await new Promise((resolve) => setTimeout(resolve, attempt * 50));
      }
    }
  }
}
