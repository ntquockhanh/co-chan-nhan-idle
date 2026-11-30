/** `rand` truyền vào được để test (mặc định Math.random) */
export const randInt = (min: number, max: number, rand: () => number = Math.random) =>
  Math.floor(rand() * (max - min + 1)) + min;

/** Chọn ngẫu nhiên theo trọng số */
export function weightedPick<T>(items: T[], weightOf: (t: T) => number, rand: () => number = Math.random): T {
  const total = items.reduce((s, i) => s + Math.max(0, weightOf(i)), 0);
  let r = rand() * total;
  for (const i of items) {
    r -= Math.max(0, weightOf(i));
    if (r <= 0) return i;
  }
  return items[items.length - 1];
}
