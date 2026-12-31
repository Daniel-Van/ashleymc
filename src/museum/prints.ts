export const GRANDEST = 8;
const [CHEAPEST, DEAREST, STEEPEST] = [20_000, 50e9, 4];
const LIFT = 0.5;
const LIFT_RATE = 2.2;
const PER_SECOND = 0.0003 / 60;
const PER_SECOND_RATE = 1.9;

const tidy = (n: number) => { const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / unit) * unit; };

// The first print costs the least and every next one costs a fixed multiple more.
export function printPrice(i: number, n: number) {
  const step = Math.min(STEEPEST, (DEAREST / CHEAPEST) ** (1 / Math.max(1, n - 1)));
  return tidy(CHEAPEST * step ** i);
}
export const liftPrice = (price: number, grade: number) => tidy(price * LIFT * LIFT_RATE ** (grade - 1));
export const printPay = (price: number, grade: number) => (grade ? price * PER_SECOND * PER_SECOND_RATE ** (grade - 1) : 0);

const [MOST_BOOST, PRINT_BOOST] = [30_000, 2.4];
// Half of a print's boost comes with buying it and the other half with making it grander.
export const galleryBoost = (grades: number[]) => {
  const share = grades.reduce((sum, grade) => sum + (grade ? 0.5 + (0.5 * (grade - 1)) / (GRANDEST - 1) : 0), 0) / Math.max(1, grades.length);
  return Math.min(MOST_BOOST, PRINT_BOOST ** grades.length) ** share;
};
