
import { DAYS, SLOTS } from './planner.js';

export class PlanDialog {
    constructor(dialog, onAdd) {
        this.dialog = dialog;
        this.onAdd = onAdd;
        this.meal = null;
        this.trigger = null;
        this.daySelect = dialog.querySelector('#day-meal');
        this.slotSelect = dialog.querySelector('#meal-slot');
        this.mealText = dialog.querySelector('#plan-meal');

        this.daySelect.innerHTML = DAYS.map((d) => `<option>${d}</option>`).join('');
        this.slotSelect.innerHTML = SLOTS.map((s) => `<option>${s}</option>`).join('');

        dialog.addEventListener('close', () => this.handleClose());
    }


    open(meal, trigger) {
        this.meal = meal;
        this.trigger = trigger;
        this.mealText.textContent = meal.name;
        this.daySelect.value = DAYS[(new Date().getDay() + 6) % 7];
        this.dialog.returnValue = '';
        this.dialog.showModal();
    }


    handleClose() {
        if (this.dialog.returnValue === 'add' && this.meal) {
            this.onAdd(this.meal, this.daySelect.value, this.slotSelect.value, this.trigger);
        }
        if (this.trigger && this.trigger.isConnected) this.trigger.focus();
        this.meal = null;
    }
}
