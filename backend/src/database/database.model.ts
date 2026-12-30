import type { Catalog } from '@shared/catalog.model';
import type { Profile } from '@shared/profile.model';

/** Shape of Data.json, the application's only source of truth. */
export interface Database {
  version: 1;
  catalog: Catalog;
  profiles: Profile[];
}
