import type { Catalog } from './catalog.model';
import type { Profile } from './profile.model';

/** Shape of Data.json, the application's only source of truth. */
export interface Database {
  version: 1;
  catalog: Catalog;
  profiles: Profile[];
}
