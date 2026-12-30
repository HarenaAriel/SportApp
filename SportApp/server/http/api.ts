import type { IncomingMessage, ServerResponse } from 'node:http';
import type { JsonDatabase } from '../database/json-database.ts';
import { ProfileRepository } from '../database/profile.repository.ts';
import { HttpError } from './http-error.ts';
import { parseNewProfile, parseProfile } from './profile.validator.ts';

const MAX_BODY_BYTES = 1_000_000;
const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

async function readJson(request: IncomingMessage): Promise<unknown> {
  // Requiring JSON forces a CORS preflight, so other websites cannot write to the database.
  if (!request.headers['content-type']?.startsWith('application/json')) {
    throw new HttpError(415, 'Le contenu doit être au format JSON');
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'Requête trop volumineuse');
    chunks.push(chunk as Buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'JSON invalide');
  }
}

function send(response: ServerResponse, status: number, body?: unknown): void {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(body === undefined ? undefined : JSON.stringify(body));
}

export function createApiHandler(database: JsonDatabase) {
  const profiles = new ProfileRepository(database);

  async function route(request: IncomingMessage, response: ServerResponse): Promise<void> {
    // Rejecting other host names protects against DNS rebinding.
    const host = request.headers.host?.split(':')[0] ?? '';
    if (!LOCAL_HOSTS.includes(host)) throw new HttpError(403, 'Accès refusé');

    const [, , resource, id] = new URL(request.url ?? '/', 'http://localhost').pathname.split('/');
    const endpoint = `${request.method} ${resource}${id ? '/:id' : ''}`;

    switch (endpoint) {
      case 'GET catalog':
        return send(response, 200, (await database.read()).catalog);
      case 'GET profiles':
        return send(response, 200, await profiles.list());
      case 'POST profiles':
        return send(
          response,
          201,
          await profiles.create(parseNewProfile(await readJson(request))),
        );
      case 'PUT profiles/:id':
        return send(
          response,
          200,
          await profiles.replace(id, parseProfile(await readJson(request))),
        );
      case 'DELETE profiles/:id':
        await profiles.remove(id);
        return send(response, 204);
      default:
        throw new HttpError(404, 'Ressource introuvable');
    }
  }

  return (request: IncomingMessage, response: ServerResponse) => {
    route(request, response).catch((error: unknown) => {
      if (error instanceof HttpError) {
        send(response, error.status, { message: error.message });
      } else {
        console.error(error);
        send(response, 500, { message: 'Erreur d’accès à la base de données' });
      }
    });
  };
}
