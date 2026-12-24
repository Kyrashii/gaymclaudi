/**
 * Sine and cosine from plain arithmetic. Math.sin may differ in the last digit between browsers,
 * and a machine that works on one phone has to work on every other one.
 */
const HALF = 1.5707963267948966;
function kernel(x: number, cos: boolean) {
  const q = x * x;
  return cos
    ? 1 + q * (-1 / 2 + q * (1 / 24 + q * (-1 / 720 + q * (1 / 40320 + q * (-1 / 3628800 + q / 479001600)))))
    : x * (1 + q * (-1 / 6 + q * (1 / 120 + q * (-1 / 5040 + q * (1 / 362880 + q * (-1 / 39916800 + q / 6227020800))))));
}
function quarter(a: number, shift: number) {
  const n = Math.floor(a / HALF + 0.5), x = a - n * HALF, k = (((n + shift) % 4) + 4) % 4;
  return k === 0 ? kernel(x, false) : k === 1 ? kernel(x, true) : k === 2 ? -kernel(x, false) : -kernel(x, true);
}
export const sin = (a: number) => quarter(a, 0);
export const cos = (a: number) => quarter(a, 1);
export const len = (x: number, y: number) => Math.sqrt(x * x + y * y);
/** One notch of the parts that can be turned: 15 degrees. */
export const NOTCH = Math.PI / 12;
