import { esc } from './utils.js';


export const skeletonCards = (count = 8) => `<ul class="meal-list" aria-hidden="true">${
  '<li class="meal-card skeleton"><div class="skeleton-img"></div><div class="skeleton-line"></div></li>'.repeat(count)}</ul>`;


export const errorBanner = (message) => `<div class="banner" role="alert"><p>${esc(message)}</p><button type="button" data-action="retry">Try again</button></div>`;


export const emptyState = (message) => `<p class="empty">${esc(message)}</p>`;


export const planButton = (meal) => `<button type="button" data-action="add-plan" data-id="${esc(meal.idMeal)}" data-name="${esc(meal.strMeal)}" data-thumb="${esc(meal.strMealThumb)}" aria-label="Add ${esc(meal.strMeal)} to plan">Add to plan</button>`;


export const favButton = (meal, isFav) => `<button type="button" class="secondary fav" data-action="fav" data-id="${esc(meal.idMeal)}" data-name="${esc(meal.strMeal)}" data-thumb="${esc(meal.strMealThumb)}" aria-pressed="${isFav}" aria-label="Favorite ${esc(meal.strMeal)}">${isFav ? '♥ Saved' : '♡ Save'}</button>`;


export const tags = (meal) => [meal.strCategory, meal.strArea].filter(Boolean)
  .map((text) => `<span class="tag">${esc(text)}</span>`).join('');


export function mealCard(meal, isFav) {
  return `<li class="meal-card">
    <a href="#/meal/${esc(meal.idMeal)}"><img src="${esc(meal.strMealThumb)}" alt="" width="250" height="250" loading="lazy"><h3>${esc(meal.strMeal)}</h3></a>
    <div class="tags">${tags(meal)}</div>
    <div class="actions">${planButton(meal)}${favButton(meal, isFav)}</div>
  </li>`;
}


export function nutritionTiles(totals, label) {
  const tile = (name, value, unit) => `<div class="tile"><dt>${name}</dt><dd>${
    value === null || value === undefined ? 'N/A' : `${Math.round(value * 10) / 10} ${unit}`}</dd></div>`;
  return `<dl class="tiles" aria-label="${esc(label)}">${tile('Calories', totals.calories, 'kcal')}${
    tile('Fat', totals.fat, 'g')}${tile('Sugar', totals.sugar, 'g')}${tile('Protein', totals.protein, 'g')}</dl>`;
}