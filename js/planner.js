/**
 * planner.js - the Planner and Favorites classes (both saved in localStorage).
 */
import { loadData, saveData } from './storage.js';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const SLOTS = ['Breakfast', 'Lunch', 'Dinner'];

/** Weekly plan: plan[day][slot] = { id, name, thumb }. */
export class Planner {
  constructor() {
    this.plan = loadData('plan', {});
  }

  /** Get the meal in a day/slot, or null. */
  get(day, slot) {
    return (this.plan[day] && this.plan[day][slot]) || null;
  }

  /** Put a meal in a day/slot, replacing what was there. */
  add(day, slot, meal) {
    this.plan[day] = this.plan[day] || {};
    this.plan[day][slot] = { id: meal.id, name: meal.name, thumb: meal.thumb };
    this.persist();
  }

  /** Empty a day/slot. */
  remove(day, slot) {
    if (this.plan[day]) delete this.plan[day][slot];
    this.persist();
  }

  /** Move a meal to another day, keeping the same slot. */
  move(day, slot, newDay) {
    const meal = this.get(day, slot);
    if (!meal || newDay === day) return;
    this.remove(day, slot);
    this.add(newDay, slot, meal);
  }

  /** All planned meals in week order: [{ day, slot, meal }]. */
  entries() {
    const list = [];
    DAYS.forEach((day) => SLOTS.forEach((slot) => {
      const meal = this.get(day, slot);
      if (meal) list.push({ day, slot, meal });
    }));
    return list;
  }

  persist() {
    saveData('plan', this.plan);
  }
}

/** Saved favorite meals: [{ id, name, thumb }]. */
export class Favorites {
  constructor() {
    this.items = loadData('favorites', []);
  }

  has(id) {
    return this.items.some((item) => item.id === id);
  }

  /** Add or remove a favorite. Returns true when it is now a favorite. */
  toggle(meal) {
    const saved = this.has(meal.id);
    this.items = saved
      ? this.items.filter((item) => item.id !== meal.id)
      : [...this.items, { id: meal.id, name: meal.name, thumb: meal.thumb }];
    saveData('favorites', this.items);
    return !saved;
  }

  list() {
    return this.items;
  }
}

// One shared instance of each, used by the whole app.
export const planner = new Planner();
export const favorites = new Favorites();