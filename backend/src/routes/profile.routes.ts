import { Router } from 'express';
import type { ProfileService } from '../services/profile.service.ts';
import {
  acknowledgeSchema,
  createProfileSchema,
  isoDate,
  measurementSchema,
  programSchema,
  sessionLogSchema,
} from '../validation/schemas.ts';

export function profileRoutes(service: ProfileService): Router {
  const router = Router();

  router.get('/', async (_request, response) => {
    response.json(await service.list());
  });

  router.post('/', async (request, response) => {
    response.status(201).json(await service.create(createProfileSchema.parse(request.body)));
  });

  router.delete('/:id', async (request, response) => {
    await service.remove(request.params.id);
    response.status(204).end();
  });

  router.get('/:id/menu', async (request, response) => {
    response.json(await service.menu(request.params.id));
  });

  router.get('/:id/reminders', async (request, response) => {
    const date = isoDate.parse(request.query['date']);
    response.json(await service.reminders(request.params.id, date));
  });

  router.post('/:id/reminders/acknowledge', async (request, response) => {
    const acknowledgement = acknowledgeSchema.parse(request.body);
    response.json(await service.acknowledgeReminders(request.params.id, acknowledgement));
  });

  router.put('/:id/program', async (request, response) => {
    const program = programSchema.parse(request.body);
    response.json(await service.updateProgram(request.params.id, program));
  });

  router.put('/:id/measurements/:date', async (request, response) => {
    const date = isoDate.parse(request.params.date);
    const values = measurementSchema.parse(request.body);
    response.json(await service.saveMeasurement(request.params.id, date, values));
  });

  router.delete('/:id/measurements/:date', async (request, response) => {
    const date = isoDate.parse(request.params.date);
    response.json(await service.removeMeasurement(request.params.id, date));
  });

  router.patch('/:id/sessions/:date/:sessionId', async (request, response) => {
    const { id, sessionId } = request.params;
    const date = isoDate.parse(request.params.date);
    const change = sessionLogSchema.parse(request.body);
    response.json(await service.updateSession(id, date, sessionId, change));
  });

  return router;
}
