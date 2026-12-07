/**
 * planDialog.js - the "Add to meal plan" dialog.
 * The <dialog> markup is static in index.html; this class fills it and reads the choice.
 */
import { DAYS, SLOTS } from './planner.js';

export class PlanDialog {
  /**
   * @param {HTMLDialogElement} dialog - the #plan-dialog element
   * @param {(meal: object, day: string, slot: string, trigger: HTMLElement) => void} onAdd - runs when the user confirms
   */
  constructor(dialog, onAdd) {
    this.dialog = dialog;
    this.onAdd = onAdd;
    this.meal = null;
    this.trigger = null; // button that opened the dialog, so focus can return to it
    this.daySelect = dialog.querySelector('#day-meal');
    this.slotSelect = dialog.querySelector('#meal-slot');
    this.mealText = dialog.querySelector('#plan-meal');

    this.daySelect.innerHTML = DAYS.map((d) => `<option>${d}</option>`).join('');
    this.slotSelect.innerHTML = SLOTS.map((s) => `<option>${s}</option>`).join('');

    dialog.addEventListener('close', () => this.handleClose());
  }

  /** Open the dialog for a meal ({ id, name, thumb }). */
  open(meal, trigger) {
    this.meal = meal;
    this.trigger = trigger;
    this.mealText.textContent = meal.name;
    // Default to today's day of the week (JS Sunday = 0, our list starts Monday).
    this.daySelect.value = DAYS[(new Date().getDay() + 6) % 7];
    this.dialog.returnValue = '';
    this.dialog.showModal();
  }

  /** Add the meal if the user pressed "Add", then restore focus. */
  handleClose() {
    if (this.dialog.returnValue === 'add' && this.meal) {
      this.onAdd(this.meal, this.daySelect.value, this.slotSelect.value, this.trigger);
    }
    if (this.trigger && this.trigger.isConnected) this.trigger.focus();
    this.meal = null;
  }
}
