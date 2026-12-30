import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors.ts';

export function errorHandler(
  error: Error & { status?: number },
  _request: Request,
  response: Response,
  // Express recognises error handlers by their four parameters.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (error instanceof ZodError) {
    response.status(400).json({ message: 'Données invalides' });
  } else if (error instanceof AppError) {
    response.status(error.status).json({ message: error.message });
  } else if (error.status && error.status < 500) {
    // Raised by Express itself, for example for malformed JSON or addresses.
    response.status(error.status).json({ message: 'Requête invalide' });
  } else {
    console.error(error);
    response.status(500).json({ message: 'Erreur d’accès à la base de données' });
  }
}
