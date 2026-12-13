// Hijri dates without any React Native imports, so tests can run them in Node (tests/hijri.test.mjs).
// ---------- Dates ----------
// One bit per month (bit 0 = Muharram), set when the month has 30 days, for 1440..1500 AH.
const UQ_FROM = 1440, UQ_START = 17785;   // 1 Muharram 1440 = day 17785 since 1 Jan 1970
const UQ = [698,1461,1450,3413,2714,2350,622,1373,2778,1748,1701,2855,2637,1197,1389,2906,1876,3913,3730,3366,2646,854,1717,2986,2962,2853,1675,2715,1370,2778,1460,3497,2898,2714,1334,630,1397,2802,1748,1705,1365,685,1213,2490,1396,2921,2898,2709,1325,2653,1242,2777,1714,3733,3626,3222,2350,2733,1386,3429,3402];
const UQ_TO = UQ_FROM + UQ.length - 1;

// Day numbers count local calendar days since 1 Jan 1970.
export const dayNum = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const dateOf = n => { const u = new Date(n * 864e5); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };

// Tabular (civil) Hijri calendar, used outside the Umm al-Qura table.
const JD0 = 2440588;   // Julian day of 1 Jan 1970
const tabStart = (y, m) => Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + 1948440 - JD0;

const uqLen = (y, m) => (UQ[y - UQ_FROM] >> (m - 1)) & 1 ? 30 : 29;
const uqYearLen = y => { let n = 0; for (let m = 1; m <= 12; m++) n += uqLen(y, m); return n; };
const inUQ = y => y >= UQ_FROM && y <= UQ_TO;

// Day number of the 1st of a Hijri month.
export function monthStart(y, m) {
  if (!inUQ(y)) return tabStart(y, m);
  let n = UQ_START;
  for (let yy = UQ_FROM; yy < y; yy++) n += uqYearLen(yy);
  for (let mm = 1; mm < m; mm++) n += uqLen(y, mm);
  return n;
}
export const monthLen = (y, m) => (inUQ(y) ? uqLen(y, m) : (m === 12 ? tabStart(y + 1, 1) : tabStart(y, m + 1)) - tabStart(y, m));

// Hijri date of a day number: { y, m, d }.
export function toHijri(n) {
  let y = Math.floor((30 * (n + JD0 - 1948440) + 10646) / 10631);
  // Step to the right year and month around the estimate (the two calendars differ by a day or two).
  while (monthStart(y + 1, 1) <= n) y++;
  while (monthStart(y, 1) > n) y--;
  let m = 12;
  while (m > 1 && monthStart(y, m) > n) m--;
  return { y, m, d: n - monthStart(y, m) + 1 };
}
export const nextMonth = (y, m, k) => { const i = y * 12 + (m - 1) + k; return [Math.floor(i / 12), (i % 12) + 1]; };

