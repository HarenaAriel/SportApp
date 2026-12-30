import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnsupportedMediaTypeError } from '../errors.ts';

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];
const METHODS_WITH_BODY = ['POST', 'PUT', 'PATCH'];

/** Rejecting other host names protects the local server against DNS rebinding. */
export function localOnly(request: Request, _response: Response, next: NextFunction): void {
  if (!LOCAL_HOSTS.includes(request.hostname)) throw new ForbiddenError('Accès refusé');
  next();
}

/** Requiring JSON forces a CORS preflight, so other websites cannot write to the database. */
export function requireJson(request: Request, _response: Response, next: NextFunction): void {
  if (METHODS_WITH_BODY.includes(request.method) && !request.is('application/json')) {
    throw new UnsupportedMediaTypeError('Le contenu doit être au format JSON');
  }
  next();
}
