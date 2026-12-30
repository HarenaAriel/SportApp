import { Router } from 'express';
import type { ProfileRepository } from '../repositories/profile.repository.ts';
import { createPlan, goalOptions } from '../services/plan.service.ts';
import { goalOptionsSchema, planSchema } from '../validation/schemas.ts';

export function catalogRoutes(repository: ProfileRepository): Router {
  const router = Router();

  router.get('/catalog', async (_request, response) => {
    response.json(await repository.catalog());
  });

  router.post('/plans/options', async (request, response) => {
    const { body } = goalOptionsSchema.parse(request.body);
    response.json(goalOptions(body, await repository.catalog()));
  });

  router.post('/plans/preview', async (request, response) => {
    const { body, goal } = planSchema.parse(request.body);
    response.json(createPlan(body, goal, await repository.catalog()).plan);
  });

  return router;
}
