// Refreshes the catalog in Data.json from public sources. Profiles are left untouched.
// Usage: npm run data:import   (set FDC_API_KEY to avoid the low DEMO_KEY rate limit)
import { readFile, writeFile } from 'node:fs/promises';
import type { Database } from '../src/app/core/models/database.model.ts';

const DATA_FILE = new URL('../Data.json', import.meta.url);
const USDA_URL = 'https://api.nal.usda.gov/fdc/v1/foods';
const EXERCISES_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const NUTRIENTS = { calories: '208', proteinG: '203', fatG: '204', carbsG: '205' } as const;

interface UsdaFood {
  fdcId: number;
  foodNutrients: { number?: string; amount?: number }[];
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return (await response.json()) as T;
}

async function fetchUsdaFoods(ids: number[]): Promise<Map<number, UsdaFood>> {
  const foods = new Map<number, UsdaFood>();
  const key = process.env['FDC_API_KEY'] ?? 'DEMO_KEY';
  for (let start = 0; start < ids.length; start += 20) {
    const batch = await getJson<UsdaFood[]>(`${USDA_URL}?api_key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fdcIds: ids.slice(start, start + 20), format: 'abridged' }),
    });
    for (const food of batch) foods.set(food.fdcId, food);
  }
  return foods;
}

const database = JSON.parse(await readFile(DATA_FILE, 'utf8')) as Database;
const { foods, exercises } = database.catalog;

const usda = await fetchUsdaFoods(foods.map((food) => food.fdcId));
for (const food of foods) {
  const source = usda.get(food.fdcId);
  if (!source) throw new Error(`USDA food ${food.fdcId} (${food.name}) not found`);
  const amount = (number: string) => {
    const nutrient = source.foodNutrients.find((n) => n.number === number);
    if (nutrient?.amount === undefined) throw new Error(`Nutrient ${number} missing: ${food.name}`);
    return Math.round(nutrient.amount * 10) / 10;
  };
  food.per100g = {
    calories: amount(NUTRIENTS.calories),
    proteinG: amount(NUTRIENTS.proteinG),
    carbsG: amount(NUTRIENTS.carbsG),
    fatG: amount(NUTRIENTS.fatG),
  };
}

const known = new Set((await getJson<{ id: string }[]>(EXERCISES_URL)).map((e) => e.id));
const unknown = exercises.filter((e) => e.sourceId && !known.has(e.sourceId));
if (unknown.length) {
  throw new Error(`Unknown exercise sources: ${unknown.map((e) => e.sourceId).join(', ')}`);
}

await writeFile(DATA_FILE, `${JSON.stringify(database, null, 2)}\n`);
console.log(`Updated ${foods.length} foods and checked ${exercises.length} exercises.`);
