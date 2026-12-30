# SportApp

Fitness web app (French UI) for several local profiles. Each profile gets a training and nutrition program computed from its BMI, goal and experience.

## Run

```bash
npm start          # API on port 3000 and the app on http://localhost:4200
npm run build      # production build
npm run serve:prod # serves the build and the API on http://localhost:4200
npm test           # plan logic and database tests
npm run lint
npm run typecheck:server
```

## Data

`Data.json` is the single source of truth: the catalog (exercises, foods, meals, goals) **and** the profiles with their measurements and session logs.

> Profiles contain personal health data. Check `Data.json` before committing it.

- Only `server/` reads or writes the file. Writes are queued and replace the file atomically.
- In the app, only `core/data/database.service.ts` talks to the server.
- `npm run data:import` refreshes food nutrients from USDA FoodData Central and checks exercise sources. Profiles are left untouched.

The server has no authentication and only listens on `127.0.0.1`. Do not expose it to a network.

## Structure

```
server/            local API over Data.json
tools/             catalog import
src/app/core/      models, data access, plan and nutrition rules
src/app/shared/    reusable components
src/app/features/  one folder per screen
```

## Sources and licences

- Exercise data: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain), translated into French. Its photos are **not** used, their rights are unclear.
- Nutrients: [USDA FoodData Central](https://fdc.nal.usda.gov/) (CC0).
- Illustrations and logo: made for this app. Fonts and icons: Space Grotesk and Material Icons, bundled locally.

Programs and calorie targets are estimates, not medical advice.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.2.
