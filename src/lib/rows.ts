// Photographs in full rows. Where the rows break is worked out here, while the
// site is built, once for each width of screen: no picture is cropped and no row
// is left half empty. Each picture gets the number in its row and its share of it.
export interface Seat { n: number; s: number }
export function rows(ratios: number[], target: number): Seat[] {
  const N = ratios.length, cost = [0, ...Array(N).fill(Infinity)], from = Array(N + 1).fill(0);
  for (let end = 1; end <= N; end++) for (let start = end - 1, sum = 0; start >= 0; start--) {
    sum += ratios[start];
    if (sum > target * 2.4 && end - start > 1) break;
    const c = cost[start] + Math.log(sum / target) ** 2;
    if (c < cost[end]) { cost[end] = c; from[end] = start; }
  }
  const seats: Seat[] = [];
  for (let end = N; end > 0; end = from[end]) {
    const row = ratios.slice(from[end], end), sum = row.reduce((a, b) => a + b, 0);
    seats.unshift(...row.map((r) => ({ n: row.length, s: +(r / sum).toFixed(5) })));
  }
  return seats;
}
