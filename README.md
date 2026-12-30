# SportApp

Fitness web app (French UI) for several local profiles. Each profile gets a training and nutrition program computed from its BMI, goal and experience.

## Run

Requires Node 22.18 or later. Run everything from this folder.

```bash
npm install
npm start            # API on port 3000, app on http://localhost:4200
npm run build        # production build of the frontend
npm run start:prod   # backend serves the build and the API on http://localhost:4200
npm test
npm run lint
npm run typecheck    # backend types
npm run data:import  # refresh food nutrients from USDA
```

## Structure

```
frontend/   Angular app: screens and display logic
backend/    Express API: business rules and data access
  src/domain/        BMI, nutrition and program rules
  src/repositories/  reads and writes profiles
  src/services/      use cases
  src/routes/        HTTP endpoints
shared/     types only, used by both sides
Data.json   exercises, foods, meals, goals and profiles
```

Keep `shared/` to types: the backend runs TypeScript directly and only strips `import type` lines.

## API

| Method and path | Purpose |
|---|---|
| `GET /api/catalog` | Exercises, goals and food guide |
| `POST /api/plans/options` | Goals available for a body, with target weight ranges |
| `POST /api/plans/preview` | Program before it is saved |
| `GET`, `POST /api/profiles` | List or create profiles |
| `DELETE /api/profiles/:id` | Delete a profile |
| `GET /api/profiles/:id/menu` | Weekly menu with portions |
| `GET /api/profiles/:id/reminders?date=` | Reminders not yet validated that day |
| `POST /api/profiles/:id/reminders/acknowledge` | Validate reminders |
| `PUT /api/profiles/:id/program` | Recalculate the program |
| `PUT`, `DELETE /api/profiles/:id/measurements/:date` | Weigh-ins |
| `PATCH /api/profiles/:id/sessions/:date/:sessionId` | Session completion and loads |

## Data

`Data.json` is the single source of truth and only the backend reads or writes it. Writes are queued and replace the file atomically.

> Profiles contain personal health data. Check `Data.json` before committing it.

The server has no authentication and only listens on `127.0.0.1`. Do not expose it to a network.

## Sources and licences

- Exercise data: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain), translated into French. Its photos are **not** used, their rights are unclear.
- Nutrients: [USDA FoodData Central](https://fdc.nal.usda.gov/) (CC0).
- Illustrations and logo: made for this app. Fonts and icons: Space Grotesk and Material Icons, bundled locally.

Programs and calorie targets are estimates, not medical advice.