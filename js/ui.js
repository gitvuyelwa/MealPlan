/**
 * ui.js - functions that return HTML strings. All API text goes through esc().
 */
import { esc } from './utils.js';

/** Placeholder cards shown while meals load. */
export const skeletonCards = (count = 8) => `<ul class="meal-list" aria-hidden="true">${
  '<li class="meal-card skeleton"><div class="skeleton-img"></div><div class="skeleton-line"></div></li>'.repeat(count)}</ul>`;

/** Error message with a retry button. */
export const errorBanner = (message) => `<div class="banner" role="alert"><p>${esc(message)}</p><button type="button" data-action="retry">Try again</button></div>`;

/** Friendly empty-state text. */
export const emptyState = (message) => `<p class="empty">${esc(message)}</p>`;

/** "Add to plan" button for a raw TheMealDB meal. */
export const planButton = (meal) => `<button type="button" data-action="add-plan" data-id="${esc(meal.idMeal)}" data-name="${esc(meal.strMeal)}" data-thumb="${esc(meal.strMealThumb)}" aria-label="Add ${esc(meal.strMeal)} to plan">Add to plan</button>`;

/** Save/unsave button; aria-pressed tells screen readers the state. */
export const favButton = (meal, isFav) => `<button type="button" class="secondary fav" data-action="fav" data-id="${esc(meal.idMeal)}" data-name="${esc(meal.strMeal)}" data-thumb="${esc(meal.strMealThumb)}" aria-pressed="${isFav}" aria-label="Favorite ${esc(meal.strMeal)}">${isFav ? '♥ Saved' : '♡ Save'}</button>`;

/** Category and cuisine tags. */
export const tags = (meal) => [meal.strCategory, meal.strArea].filter(Boolean)
  .map((text) => `<span class="tag">${esc(text)}</span>`).join('');

/** One meal card. The image is decorative because the heading names the meal. */
export function mealCard(meal, isFav) {
  return `<li class="meal-card">
    <a href="#/meal/${esc(meal.idMeal)}"><img src="${esc(meal.strMealThumb)}" alt="" width="250" height="250" loading="lazy"><h3>${esc(meal.strMeal)}</h3></a>
    <div class="tags">${tags(meal)}</div>
    <div class="actions">${planButton(meal)}${favButton(meal, isFav)}</div>
  </li>`;
}

/** Four nutrition tiles. A null value shows "N/A". */
export function nutritionTiles(totals, label) {
  const tile = (name, value, unit) => `<div class="tile"><dt>${name}</dt><dd>${
    value === null || value === undefined ? 'N/A' : `${Math.round(value * 10) / 10} ${unit}`}</dd></div>`;
  return `<dl class="tiles" aria-label="${esc(label)}">${tile('Calories', totals.calories, 'kcal')}${
    tile('Fat', totals.fat, 'g')}${tile('Sugar', totals.sugar, 'g')}${tile('Protein', totals.protein, 'g')}</dl>`;
}