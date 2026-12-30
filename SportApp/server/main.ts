// Local API over Data.json. Pass `--static <dir>` to also serve the production build.
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { JsonDatabase } from './database/json-database.ts';
import { createApiHandler } from './http/api.ts';
import { createStaticHandler } from './http/static.ts';

const { values } = parseArgs({ options: { static: { type: 'string' } } });
const port = Number(process.env['PORT'] ?? (values.static ? 4200 : 3000));
const dataFile =
  process.env['DATA_FILE'] ?? fileURLToPath(new URL('../Data.json', import.meta.url));

const api = createApiHandler(new JsonDatabase(dataFile));
const files = values.static ? createStaticHandler(values.static) : null;

createServer((request, response) => {
  if (!files || request.url?.startsWith('/api/')) return api(request, response);
  return files(request, response);
}).listen(port, '127.0.0.1', () => {
  console.log(`SportApp server on http://localhost:${port} (data: ${dataFile})`);
});
