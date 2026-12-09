import { correctPortion } from './portion.mjs';
const original = {weight_g:200,calories:260,protein:5.4,carbs:56,fat:0.6};
const grams = document.querySelector('#grams');
function render() {
  const meal = correctPortion(original, grams.valueAsNumber);
  document.querySelector('#weight').textContent = meal.weight_g + ' g';
  document.querySelector('#result').textContent = '估算 ' + meal.calories + ' kcal · 蛋白质 ' + meal.protein + ' g · 碳水 ' + meal.carbs + ' g · 脂肪 ' + meal.fat + ' g';
}
grams.addEventListener('input', render);
document.querySelector('#reset').addEventListener('click', () => { grams.value = original.weight_g; render(); });
render();
