const UNIT_TO_GRAMS = { g: 1, kg: 1000, oz: 28.35, lb: 453.6, lbs: 453.6, ml: 1, l: 1000 };

/** Convert "1 1/2", "1/2", or "2.5" into a number. */
function toNumber(text) {
  return text.trim().split(/\s+/).reduce((sum, part) => {
    if (part.includes('/')) {
      const [top, bottom] = part.split('/').map(Number);
      return sum + top / bottom;
    }
    return sum + Number(part);
  }, 0);
}


export function measureToGrams(measure) {
  const match = /^(\d+(?:\.\d+)?(?:\s+\d+\/\d+|\/\d+)?)\s*(kg|g|oz|lbs|lb|ml|l)\b/i.exec(measure.trim());
  return match ? toNumber(match[1]) * UNIT_TO_GRAMS[match[2].toLowerCase()] : null;
}


export const emptyTotals = () => ({ calories: 0, fat: 0, sugar: 0, protein: 0 });


export function scaleNutrition(data, grams) {
  const factor = grams / 100;
  return {
    calories: (data.calories || 0) * factor,
    fat: (data.fat || 0) * factor,
    sugar: (data.sugar || 0) * factor,
    protein: (data.protein || 0) * factor,
  };
}


export function addTotals(a, b) {
  return {
    calories: a.calories + b.calories,
    fat: a.fat + b.fat,
    sugar: a.sugar + b.sugar,
    protein: a.protein + b.protein,
  };
}
