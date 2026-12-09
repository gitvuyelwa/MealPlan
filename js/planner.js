import { loadData, saveData } from './storage.js';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const SLOTS = ['Breakfast', 'Lunch', 'Dinner'];


export class Planner {
  constructor() {
    this.plan = loadData('plan', {});
  }


  get(day, slot) {
    return (this.plan[day] && this.plan[day][slot]) || null;
  }


  add(day, slot, meal) {
    this.plan[day] = this.plan[day] || {};
    this.plan[day][slot] = { id: meal.id, name: meal.name, thumb: meal.thumb };
    this.persist();
  }

 
  remove(day, slot) {
    if (this.plan[day]) delete this.plan[day][slot];
    this.persist();
  }


  move(day, slot, newDay) {
    const meal = this.get(day, slot);
    if (!meal || newDay === day) return;
    this.remove(day, slot);
    this.add(newDay, slot, meal);
  }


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


export class Favorites {
  constructor() {
    this.items = loadData('favorites', []);
  }

  has(id) {
    return this.items.some((item) => item.id === id);
  }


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


export const planner = new Planner();
export const favorites = new Favorites();