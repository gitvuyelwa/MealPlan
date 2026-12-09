const BASE = 'https://www.themealdb.com/api/json/v1/1';
const mealCache = new Map();


async function request(path) {
  const response = await fetch(`${BASE}/${path}`);
  if (!response.ok) throw new Error(`TheMealDB error ${response.status}`);
  return response.json();
}


export async function searchMeals(query) {
  const data = await request(`search.php?s=${encodeURIComponent(query)}`);
  return data.meals || [];
}


export function getMeal(id) {
  if (!mealCache.has(id)) {
    const promise = request(`lookup.php?i=${encodeURIComponent(id)}`)
      .then((data) => (data.meals ? data.meals[0] : null))
      .catch((error) => {
        mealCache.delete(id);
        throw error;
      });
    mealCache.set(id, promise);
  }
  return mealCache.get(id);
}


export async function randomMeal() {
  const data = await request('random.php');
  return data.meals[0];
}


export async function getCategories() {
  const data = await request('categories.php');
  return data.categories || [];
}


export async function getAreas() {
  const data = await request('list.php?a=list');
  return (data.meals || []).map((item) => item.strArea);
}


export async function filterMeals(kind, value) {
  const data = await request(`filter.php?${kind}=${encodeURIComponent(value)}`);
  return data.meals || [];
}


export function getIngredients(meal) {
  const list = [];
  for (let i = 1; i <= 20; i += 1) {
    const name = (meal[`strIngredient${i}`] || '').trim();
    if (name) list.push({ name, measure: (meal[`strMeasure${i}`] || '').trim() });
  }
  return list;
}