/**
 * views.js - one render function per page. Each writes into the #app element.
 */
import { searchMeals, getMeal, randomMeal, getCategories, getAreas, filterMeals, getIngredients } from './mealApi.js';
import { lookupNutrition } from './nutritionApi.js';
import { measureToGrams, scaleNutrition, addTotals, emptyTotals } from './nutritionCalc.js';
import { planner, favorites, DAYS, SLOTS } from './planner.js';
import { buildGroceryList, getChecked } from './groceryList.js';
import { loadData, saveData } from './storage.js';
import { debounce, esc, $ } from './utils.js';
import { mealCard, skeletonCards, errorBanner, emptyState, nutritionTiles, planButton, favButton, tags } from './ui.js';

const CHIPS = ['Beef', 'Chicken', 'Seafood', 'Vegetarian', 'Dessert'];
let retryAction = null; // what the "Try again" button re-runs

/** Re-run the last failed load. */
export function retry() {
  if (retryAction) retryAction();
}

/** Home: search, filters, and results. */
export function renderHome(app) {
  document.title = 'Meal Plan 101 | Find a meal';
  app.innerHTML = `<section class="hero" aria-labelledby="home-title">
      <h1 id="home-title">Find your next meal</h1>
      <p>Search hundreds of recipes, add them to your week, and get a grocery list and nutrition estimate in one place.</p>
      <form id="search-form" class="search-form" role="search">
        <label class="sr-only" for="q">Search meals by name</label>
        <input id="q" type="search" placeholder="Search meals, for example chicken" autocomplete="off">
        <button type="submit">Search</button>
        <button type="button" id="surprise" class="secondary">Surprise me</button>
      </form>
    </section>
    <div class="filters">
      <label>Category <select id="category"><option value="">All</option></select></label>
      <label>Cuisine <select id="area"><option value="">All</option></select></label>
    </div>
    <div class="chips" role="group" aria-label="Quick categories">${CHIPS.map((c) => `<button type="button" class="chip" data-chip="${c}">${c}</button>`).join('')}</div>
    <h2 id="results-title">Chicken meals</h2>
    <div id="results" aria-live="polite"></div>`;

  const results = $('#results');
  const input = $('#q');
  const category = $('#category');
  const area = $('#area');

  /** Show skeletons, run the loader, then show cards or a message. */
  async function show(heading, loader) {
    $('#results-title').textContent = heading;
    results.innerHTML = skeletonCards();
    try {
      const meals = await loader();
      results.innerHTML = meals.length
        ? `<ul class="meal-list">${meals.map((m) => mealCard(m, favorites.has(m.idMeal))).join('')}</ul>`
        : emptyState('No meals found. Try a different search.');
    } catch {
      results.innerHTML = errorBanner('Could not load meals. Check your connection and try again.');
      retryAction = () => show(heading, loader);
    }
  }

  function search() {
    const query = input.value.trim();
    if (query) show(`Results for "${query}"`, () => searchMeals(query));
  }

  $('#search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    search();
  });
  input.addEventListener('input', debounce(() => {
    if (input.value.trim().length >= 3) search();
  }));
  category.addEventListener('change', () => {
    if (!category.value) return;
    area.value = '';
    show(`${category.value} meals`, () => filterMeals('c', category.value));
  });
  area.addEventListener('change', () => {
    if (!area.value) return;
    category.value = '';
    show(`${area.value} meals`, () => filterMeals('a', area.value));
  });
  app.querySelectorAll('[data-chip]').forEach((chip) => chip.addEventListener('click', () => {
    category.value = chip.dataset.chip;
    area.value = '';
    show(`${chip.dataset.chip} meals`, () => filterMeals('c', chip.dataset.chip));
  }));
  $('#surprise').addEventListener('click', async () => {
    try {
      const meal = await randomMeal();
      window.location.hash = `#/meal/${meal.idMeal}`;
    } catch {
      results.innerHTML = errorBanner('Could not pick a random meal. Try again.');
      retryAction = () => $('#surprise').click();
    }
  });

  // Fill the filter dropdowns; the page still works if these requests fail.
  getCategories().then((list) => {
    category.insertAdjacentHTML('beforeend', list.map((c) => `<option>${esc(c.strCategory)}</option>`).join(''));
  }).catch(() => { /* filters stay on "All" */ });
  getAreas().then((list) => {
    area.insertAdjacentHTML('beforeend', list.map((a) => `<option>${esc(a)}</option>`).join(''));
  }).catch(() => { /* filters stay on "All" */ });

  show('Chicken meals', () => filterMeals('c', 'Chicken'));
}

/** Show nutrition for one ingredient in the panel on the detail page. */
export async function showIngredientNutrition(name) {
  const panel = $('#nutrition-panel');
  if (!panel) return;
  panel.innerHTML = `<p>Looking up ${esc(name)}...</p>`;
  try {
    const data = await lookupNutrition(name);
    panel.innerHTML = data
      ? `<h3>${esc(name)}, per 100 g</h3><p class="note">Closest match: ${esc(data.product)}${data.brand ? ` by ${esc(data.brand)}` : ''}</p>${nutritionTiles(data, `Nutrition per 100 g for ${name}`)}`
      : emptyState(`No nutrition data found for ${name}.`);
  } catch (error) {
    panel.innerHTML = errorBanner(error.message || 'Could not load nutrition data.');
    retryAction = () => showIngredientNutrition(name);
  }
}

/** Estimate a meal's nutrition from its ingredients with weight or volume measures. */
async function estimateMeal(meal, ingredients) {
  const out = $('#estimate-out');
  const usable = ingredients
    .map((item) => ({ ...item, grams: measureToGrams(item.measure) }))
    .filter((item) => item.grams)
    .slice(0, 8); // keep within the Open Food Facts request limit
  if (!usable.length) {
    out.innerHTML = emptyState('No ingredients have gram or millilitre measures, so a total cannot be estimated.');
    return;
  }
  out.textContent = 'Looking up ingredients...';
  let totals = emptyTotals();
  let counted = 0;
  for (const item of usable) {
    try {
      const data = await lookupNutrition(item.name);
      if (data) {
        totals = addTotals(totals, scaleNutrition(data, item.grams));
        counted += 1;
      }
    } catch {
      break; // stop on a rate limit or network error and show what we have
    }
  }
  if (!counted) {
    out.innerHTML = errorBanner('Could not estimate this meal right now. Try again in a minute.');
    retryAction = () => estimateMeal(meal, ingredients);
    return;
  }
  const saved = loadData('mealTotals', {});
  saved[meal.idMeal] = totals;
  saveData('mealTotals', saved);
  out.innerHTML = `${nutritionTiles(totals, 'Estimated nutrition for this meal')}<p class="note">Estimate based on ${counted} of ${ingredients.length} ingredients. Only ingredients measured in grams or millilitres are counted.</p>`;
}

/** Meal detail page. */
export async function renderMeal(app, id) {
  document.title = 'Meal Plan 101 | Recipe';
  app.innerHTML = '<h1>Loading meal...</h1><p class="empty">Fetching the recipe from TheMealDB.</p>';
  try {
    const meal = await getMeal(id);
    if (!meal) {
      app.innerHTML = `<a class="back" href="#/">Back to meals</a><h1>Meal not found</h1>${emptyState('We could not find that meal.')}`;
      return;
    }
    document.title = `${meal.strMeal} | Meal Plan 101`;
    const ingredients = getIngredients(meal);
    const steps = (meal.strInstructions || '').split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !/^step\s*\d+$/i.test(line));
    app.innerHTML = `<a class="back" href="#/">Back to meals</a>
      <article class="detail">
        <img src="${esc(meal.strMealThumb)}" alt="${esc(meal.strMeal)}" width="500" height="500" fetchpriority="high">
        <div>
          <h1>${esc(meal.strMeal)}</h1>
          <div class="tags">${tags(meal)}</div>
          <div class="actions">${planButton(meal)}${favButton(meal, favorites.has(meal.idMeal))}</div>
          <section aria-labelledby="est-title">
            <h2 id="est-title">Estimated nutrition</h2>
            <button type="button" id="estimate">Estimate this meal</button>
            <div id="estimate-out" aria-live="polite"></div>
          </section>
        </div>
      </article>
      <section>
        <h2>Ingredients</h2>
        <ul class="ingredients">${ingredients.map((item) => `<li><span>${esc(item.measure)} ${esc(item.name)}</span>
          <button type="button" class="secondary small" data-action="nutrition" data-name="${esc(item.name)}" aria-label="Nutrition for ${esc(item.name)}">Nutrition</button></li>`).join('')}</ul>
        <div id="nutrition-panel" aria-live="polite"></div>
      </section>
      <section>
        <h2>Instructions</h2>
        <ol class="steps">${steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
      </section>`;
    $('#estimate').addEventListener('click', () => estimateMeal(meal, ingredients));
  } catch {
    app.innerHTML = `<h1>Meal not available</h1>${errorBanner('Could not load this meal. Check your connection and try again.')}`;
    retryAction = () => renderMeal(app, id);
  }
}

/** Weekly planner with daily and weekly estimated totals. */
export function renderPlanner(app) {
  document.title = 'Meal Plan 101 | Weekly planner';
  const saved = loadData('mealTotals', {});
  let week = emptyTotals();
  let missing = 0;
  const days = DAYS.map((day) => {
    let dayTotals = emptyTotals();
    const slots = SLOTS.map((slot) => {
      const meal = planner.get(day, slot);
      if (!meal) return `<li class="slot"><span class="slot-name">${slot}</span><a href="#/">Add a meal</a></li>`;
      if (saved[meal.id]) dayTotals = addTotals(dayTotals, saved[meal.id]);
      else missing += 1;
      const options = DAYS.map((d) => `<option${d === day ? ' selected' : ''}>${d}</option>`).join('');
      return `<li class="slot"><span class="slot-name">${slot}</span><a href="#/meal/${esc(meal.id)}">${esc(meal.name)}</a>
        <label class="sr-only" for="mv-${day}-${slot}">Move ${esc(meal.name)} to another day</label>
        <select id="mv-${day}-${slot}" data-action="move" data-day="${day}" data-slot="${slot}">${options}</select>
        <button type="button" class="secondary small" data-action="remove" data-day="${day}" data-slot="${slot}" aria-label="Remove ${esc(meal.name)} from ${day} ${slot}">Remove</button></li>`;
    }).join('');
    week = addTotals(week, dayTotals);
    return `<section class="day"><h2>${day}</h2><ul>${slots}</ul><p class="note">About ${Math.round(dayTotals.calories)} kcal</p></section>`;
  }).join('');
  const note = missing
    ? `${missing} planned meal(s) have no estimate yet. Open a meal and choose "Estimate this meal" to include it.`
    : 'Estimates only, based on ingredients measured in grams or millilitres.';
  app.innerHTML = `<h1>Weekly planner</h1><div class="planner">${days}</div>
    <section class="week"><h2>Weekly totals</h2>${nutritionTiles(week, 'Estimated weekly totals')}<p class="note">${note}</p>
    <a class="button" href="#/grocery">Make grocery list</a></section>`;
}

/** Saved favourites. */
export function renderFavorites(app) {
  document.title = 'Meal Plan 101 | Favourites';
  const items = favorites.list();
  app.innerHTML = `<h1>Favourites</h1>${items.length
    ? `<h2 class="sr-only">Saved meals</h2><ul class="meal-list">${items.map((f) => mealCard({ idMeal: f.id, strMeal: f.name, strMealThumb: f.thumb }, true)).join('')}</ul>`
    : emptyState('No favourites yet. Choose "Save" on a meal to keep it here.')}`;
}

/** Grocery list built from the plan, with check-off. */
export async function renderGrocery(app) {
  document.title = 'Meal Plan 101 | Grocery list';
  if (!planner.entries().length) {
    app.innerHTML = `<h1>Grocery list</h1>${emptyState('Your plan is empty. Add meals in the planner to build a list.')}`;
    return;
  }
  app.innerHTML = '<h1>Grocery list</h1><p class="empty">Building your list...</p>';
  try {
    const items = await buildGroceryList(planner);
    const checked = getChecked();
    app.innerHTML = `<h1>Grocery list</h1>
      <div class="actions"><button type="button" data-action="copy">Copy list</button><button type="button" class="secondary" data-action="uncheck">Clear checked</button></div>
      <ul class="grocery" id="grocery">${items.map((item) => `<li><label><input type="checkbox" data-action="check" data-name="${esc(item.name)}"${checked[item.name.toLowerCase()] ? ' checked' : ''}>
        <span class="item-name">${esc(item.name)}</span> <span class="qty">${esc(item.measures.join(' + '))}</span></label></li>`).join('')}</ul>`;
  } catch {
    app.innerHTML = `<h1>Grocery list</h1>${errorBanner('Could not build your list. Check your connection and try again.')}`;
    retryAction = () => renderGrocery(app);
  }
}