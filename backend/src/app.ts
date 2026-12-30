import express from 'express';
import type { Express } from 'express';
import { JsonDatabase } from './database/json-database.ts';
import { NotFoundError } from './errors.ts';
import { errorHandler } from './middleware/error-handler.ts';
import { localOnly, requireJson } from './middleware/security.ts';
import { ProfileRepository } from './repositories/profile.repository.ts';
import { catalogRoutes } from './routes/catalog.routes.ts';
import { profileRoutes } from './routes/profile.routes.ts';
import { ProfileService } from './services/profile.service.ts';

export interface AppOptions {
  dataFile: string;
  /** Folder of the built frontend, served when given. */
  staticDir?: string;
}

export function createApp({ dataFile, staticDir }: AppOptions): Express {
  const repository = new ProfileRepository(new JsonDatabase(dataFile));

  const api = express.Router();
  api.use(requireJson, express.json({ limit: '100kb' }));
  api.use(catalogRoutes(repository));
  api.use('/profiles', profileRoutes(new ProfileService(repository)));
  api.use(() => {
    throw new NotFoundError('Ressource introuvable');
  });

  const app = express();
  app.disable('x-powered-by');
  app.use(localOnly);
  app.use('/api', api);

  if (staticDir) {
    app.use(express.static(staticDir));
    app.use((request, response, next) => {
      if (request.method !== 'GET') return next();
      response.sendFile('index.html', { root: staticDir });
    });
  }

  app.use(errorHandler);
  return app;
}
