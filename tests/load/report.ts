import { crowd } from './crowd.ts';

const show = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
console.log('| People at once | Seated | Houses open | Floors | Doors tried each | Time to work out |\n|---:|---:|---:|---:|---:|---:|');
for (const people of [5, 1_000, 1_000_000, 1_000_000_000, 100_000_000_000]) {
  const from = performance.now();
  const c = crowd(people);
  if (Math.abs(c.seated / people - 1) > 1e-6) { console.error(`${show(people - c.seated)} people left outside`); process.exitCode = 1; }
  console.log(`| ${show(people)} | ${show(c.seated)} | ${show(c.open)} | ${c.floors} | ${c.steps.toFixed(1)} | ${(performance.now() - from).toFixed(0)} ms |`);
}
