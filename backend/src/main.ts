// Local API over Data.json. Pass `--static <dir>` to also serve the built frontend.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createApp } from './app.ts';

const { values } = parseArgs({ options: { static: { type: 'string' } } });
const staticDir = values.static && resolve(values.static);
const port = Number(process.env['PORT'] ?? (staticDir ? 4200 : 3000));
const dataFile =
  process.env['DATA_FILE'] ?? fileURLToPath(new URL('../../Data.json', import.meta.url));

createApp({ dataFile, staticDir }).listen(port, '127.0.0.1', (error) => {
  if (error) throw error;
  console.log(`SportApp server on http://localhost:${port} (data: ${dataFile})`);
});
