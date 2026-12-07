/**
 * main.js - entry point: mobile menu, hash routing and delegated actions.
 * Views render dynamic markup into #app; header, footer, dialog and toast are static in index.html.
 */
import {
  renderHome, renderMeal, renderPlanner, renderFavorites, renderGrocery,
  showIngredientNutrition, retry,
} from './views.js';
import { planner, favorites } from './planner.js';
import { setChecked, clearChecked } from './groceryList.js';
import { PlanDialog } from './planDialog.js';
import { showToast } from './toast.js';
import { favButton } from './ui.js';

const app = document.querySelector('#app');
const hamBtn = document.querySelector('#ham-btn');
const navBar = document.querySelector('#nav-bar');

const routes = {
  home: () => renderHome(app),
  planner: () => renderPlanner(app),
  grocery: () => renderGrocery(app),
  favorites: () => renderFavorites(app),
  meal: (id) => renderMeal(app, id),
};

/** Read the current route name and optional id from the hash (e.g. #/meal/52772). */
function currentRoute() {
  const [route, id] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: routes[route] ? route : 'home', id };
}

/** Open or close the mobile navigation menu. */
function toggleMenu(forceOpen) {
  const isOpen = hamBtn.classList.toggle('show', forceOpen);
  navBar.classList.toggle('show', isOpen);
  hamBtn.setAttribute('aria-expanded', String(isOpen));
}

/** Mark the active nav link with aria-current. */
function updateNav(route) {
  document.querySelectorAll('#nav-bar a').forEach((link) => {
    if (link.dataset.nav === route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

/** Play the page-enter animation on #app. */
function animateEnter() {
  app.classList.remove('enter');
  void app.offsetWidth; // force a reflow so the animation restarts
  app.classList.add('enter');
}

/**
 * Render the view for the current hash.
 * @param {boolean} moveFocus - false when re-rendering the same page after an action
 */
async function handleRoute(moveFocus = true) {
  const { name, id } = currentRoute();
  updateNav(name);
  if (moveFocus) animateEnter();
  await routes[name](id);
  if (moveFocus) {
    app.focus();
    window.scrollTo(0, 0);
  } else if (!app.contains(document.activeElement)) {
    app.focus({ preventScroll: true }); // keep keyboard users inside the page after a re-render
  }
}

/** Add the chosen meal to the plan and confirm with a toast and bounce. */
function addToPlan(meal, day, slot, trigger) {
  planner.add(day, slot, meal);
  showToast(`${meal.name} added to ${day} ${slot.toLowerCase()}`);
  if (trigger && trigger.isConnected) {
    trigger.classList.remove('bounce');
    void trigger.offsetWidth;
    trigger.classList.add('bounce');
  }
}

const planDialog = new PlanDialog(document.querySelector('#plan-dialog'), addToPlan);

/** Read the meal stored on a button's data attributes. */
const mealFrom = (el) => ({ id: el.dataset.id, name: el.dataset.name, thumb: el.dataset.thumb });

/** Toggle a favorite and update every matching button on the page. */
function toggleFavorite(el) {
  const meal = mealFrom(el);
  const isFav = favorites.toggle(meal);
  showToast(isFav ? `${meal.name} saved to favourites` : `${meal.name} removed from favourites`);
  if (currentRoute().name === 'favorites') {
    handleRoute(false);
    return;
  }
  document.querySelectorAll(`[data-action="fav"][data-id="${CSS.escape(meal.id)}"]`).forEach((btn) => {
    btn.outerHTML = favButton({ idMeal: meal.id, strMeal: meal.name, strMealThumb: meal.thumb }, isFav);
  });
  // outerHTML replaced the clicked button, so give focus to its replacement.
  const fresh = document.querySelector(`[data-action="fav"][data-id="${CSS.escape(meal.id)}"]`);
  if (fresh) fresh.focus({ preventScroll: true });
}

/** Copy the grocery list as plain text. */
async function copyGroceryList() {
  const text = [...document.querySelectorAll('#grocery li')]
    .map((li) => `${li.querySelector('.item-name').textContent} ${li.querySelector('.qty').textContent}`.trim())
    .join('\n');
  try {
    await navigator.clipboard.writeText(text);
    showToast('Grocery list copied');
  } catch {
    showToast('Copy is not available in this browser');
  }
}

/** Handle every button click that carries a data-action attribute. */
function handleClick(event) {
  const el = event.target.closest('[data-action]');
  if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
  const { action, name, day, slot } = el.dataset;
  switch (action) {
    case 'nutrition':
      showIngredientNutrition(name);
      break;
    case 'retry':
      retry();
      break;
    case 'add-plan':
      planDialog.open(mealFrom(el), el);
      break;
    case 'fav':
      toggleFavorite(el);
      break;
    case 'remove':
      planner.remove(day, slot);
      showToast(`Removed from ${day} ${slot.toLowerCase()}`);
      handleRoute(false);
      break;
    case 'uncheck':
      clearChecked();
      handleRoute(false);
      break;
    case 'copy':
      copyGroceryList();
      break;
    default:
      break;
  }
}

/** Handle select and checkbox changes. */
function handleChange(event) {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'check') setChecked(el.dataset.name, el.checked);
  if (el.dataset.action === 'move') {
    planner.move(el.dataset.day, el.dataset.slot, el.value);
    showToast(`Moved to ${el.value}`);
    handleRoute(false);
  }
}

hamBtn.addEventListener('click', () => toggleMenu());
navBar.addEventListener('click', (event) => {
  if (event.target.closest('a')) toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && hamBtn.classList.contains('show')) {
    toggleMenu(false);
    hamBtn.focus();
  }
});
document.addEventListener('click', handleClick);
document.addEventListener('change', handleChange);
window.addEventListener('hashchange', () => handleRoute());
handleRoute();
