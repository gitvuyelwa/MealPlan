import { getMeal, getIngredients } from './mealApi.js';
import { loadData, saveData } from './storage.js';


export async function buildGroceryList(planner) {
  const ids = planner.entries().map((entry) => entry.meal.id);
  const meals = await Promise.all(ids.map((id) => getMeal(id)));
  const items = new Map();
  meals.filter(Boolean).forEach((meal) => {
    getIngredients(meal).forEach(({ name, measure }) => {
      const key = name.toLowerCase();
      const item = items.get(key) || { name, measures: [] };
      if (measure) item.measures.push(measure);
      items.set(key, item);
    });
  });
  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name));
}


export const getChecked = () => loadData('groceryChecked', {});


export function setChecked(name, value) {
  const checked = getChecked();
  if (value) checked[name.toLowerCase()] = true;
  else delete checked[name.toLowerCase()];
  saveData('groceryChecked', checked);
}


export function clearChecked() {
  saveData('groceryChecked', {});
}