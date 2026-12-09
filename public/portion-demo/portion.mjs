// Correct from the original estimate, never from previously rounded values.
export function correctPortion(original, grams) {
  if (!original || !(Number.isFinite(grams) && grams > 0 && Number.isFinite(original.weight_g) && original.weight_g > 0)) return null;
  const scaled = { ...original, weight_g: grams };
  for (const key of ['calories', 'protein', 'carbs', 'fat']) {
    if (!Number.isFinite(original[key]) || original[key] < 0) return null;
    const value = original[key] * (grams / original.weight_g);
    if (!Number.isFinite(value)) return null;
    scaled[key] = Number(value.toFixed(key === 'calories' ? 0 : 1));
  }
  return scaled;
}
