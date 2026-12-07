/**
 * mealApi.js - all TheMealDB requests.
 * Docs: https://www.themealdb.com/api.php (test key "1").
 */
const BASE = 'https://www.themealdb.com/api/json/v1/1';
const mealCache = new Map(); // id -> Promise of meal, so repeat views are instant

/** Fetch JSON from TheMealDB and throw on HTTP errors. */
async function request(path) {
  const response = await fetch(`${BASE}/${path}`);
  if (!response.ok) throw new Error(`TheMealDB error ${response.status}`);
  return response.json();
}

/** Search meals by name. TheMealDB returns null when nothing matches. */
export async function searchMeals(query) {
  const data = await request(`search.php?s=${encodeURIComponent(query)}`);
  return data.meals || [];
}

/** Get the full details of one meal (cached). */
export function getMeal(id) {
  if (!mealCache.has(id)) {
    const promise = request(`lookup.php?i=${encodeURIComponent(id)}`)
      .then((data) => (data.meals ? data.meals[0] : null))
      .catch((error) => {
        mealCache.delete(id); // do not cache failures
        throw error;
      });
    mealCache.set(id, promise);
  }
  return mealCache.get(id);
}

/** Get one random meal. */
export async function randomMeal() {
  const data = await request('random.php');
  return data.meals[0];
}

/** List all meal categories. */
export async function getCategories() {
  const data = await request('categories.php');
  return data.categories || [];
}

/** List all cuisines (areas) as an array of names. */
export async function getAreas() {
  const data = await request('list.php?a=list');
  return (data.meals || []).map((item) => item.strArea);
}

/** Filter meals by category ("c") or cuisine ("a"). */
export async function filterMeals(kind, value) {
  const data = await request(`filter.php?${kind}=${encodeURIComponent(value)}`);
  return data.meals || [];
}

/** Turn the numbered strIngredient/strMeasure fields into a clean array. */
export function getIngredients(meal) {
  const list = [];
  for (let i = 1; i <= 20; i += 1) {
    const name = (meal[`strIngredient${i}`] || '').trim();
    if (name) list.push({ name, measure: (meal[`strMeasure${i}`] || '').trim() });
  }
  return list;
}