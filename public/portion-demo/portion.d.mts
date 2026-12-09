type Nutrients = {weight_g: number; calories: number; protein: number; carbs: number; fat: number};
export function correctPortion<T extends Nutrients>(original: T, grams: number): T | null;
