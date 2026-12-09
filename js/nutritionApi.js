import { loadData, saveData } from './storage.js';

const SEARCH_URL = 'https://search.openfoodfacts.org/search';
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
const MAX_PER_MINUTE = 10;
const recentRequests = [];

function allowRequest() {
  const now = Date.now();
  while (recentRequests.length && now - recentRequests[0] > 60000) recentRequests.shift();
  if (recentRequests.length >= MAX_PER_MINUTE) return false;
  recentRequests.push(now);
  return true;
}


const num = (value) => (typeof value === 'number' ? value : null);


function brandText(brands) {
  const list = Array.isArray(brands) ? brands : [brands];
  return list.filter(Boolean).map((b) => String(b).replace(/^[a-z]{2}:/, '')).join(', ');
}


function pickBest(products, key) {
  const hasKcal = (p) => p.nutriments && num(p.nutriments['energy-kcal_100g']) !== null;
  const startsWith = (p) => (p.product_name || '').toLowerCase().startsWith(key);
  return products.find((p) => hasKcal(p) && startsWith(p))
    || products.find(hasKcal)
    || products[0];
}


export async function lookupNutrition(name) {
  const key = name.toLowerCase().trim();
  const cache = loadData('nutritionCache', {});
  const hit = cache[key];
  if (hit && Date.now() - hit.time < CACHE_TTL) return hit.data;

  if (!allowRequest()) {
    throw new Error('Too many nutrition lookups. Wait a minute and try again.');
  }
  const params = new URLSearchParams({
    q: key,
    page_size: '10',
    fields: 'product_name,brands,nutriments',
  });
  const response = await fetch(`${SEARCH_URL}?${params}`);
  if (!response.ok) throw new Error(`Open Food Facts error ${response.status}`);
  const json = await response.json();

  const products = json.hits || [];
  const best = pickBest(products, key);
  const n = best ? best.nutriments || {} : {};
  const data = best ? {
    product: best.product_name || name,
    brand: brandText(best.brands),
    calories: num(n['energy-kcal_100g']),
    fat: num(n.fat_100g),
    sugar: num(n.sugars_100g),
    protein: num(n.proteins_100g),
  } : null;

  cache[key] = { time: Date.now(), data };
  saveData('nutritionCache', cache);
  return data;
}
