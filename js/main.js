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


function currentRoute() {
  const [route, id] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: routes[route] ? route : 'home', id };
}


function toggleMenu(forceOpen) {
  const isOpen = hamBtn.classList.toggle('show', forceOpen);
  navBar.classList.toggle('show', isOpen);
  hamBtn.setAttribute('aria-expanded', String(isOpen));
}


function updateNav(route) {
  document.querySelectorAll('#nav-bar a').forEach((link) => {
    if (link.dataset.nav === route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}


function animateEnter() {
  app.classList.remove('enter');
  void app.offsetWidth; 
  app.classList.add('enter');
}


/* @param {boolean} moveFocus*/

async function handleRoute(moveFocus = true) {
  const { name, id } = currentRoute();
  updateNav(name);
  if (moveFocus) animateEnter();
  await routes[name](id);
  if (moveFocus) {
    app.focus();
    window.scrollTo(0, 0);
  } else if (!app.contains(document.activeElement)) {
    app.focus({ preventScroll: true }); 
  }
}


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


const mealFrom = (el) => ({ id: el.dataset.id, name: el.dataset.name, thumb: el.dataset.thumb });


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
 
  const fresh = document.querySelector(`[data-action="fav"][data-id="${CSS.escape(meal.id)}"]`);
  if (fresh) fresh.focus({ preventScroll: true });
}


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
