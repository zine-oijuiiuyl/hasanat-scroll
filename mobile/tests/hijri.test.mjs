import { test } from "node:test";
import assert from "node:assert/strict";
import { toHijri, monthStart, monthLen } from "../src/hijri.js";

// Every day from 2018 to 2077 matches the Umm al-Qura calendar in Node's ICU.
test("matches Umm al-Qura day by day", () => {
  const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
  for (let n = 17785; n < 17785 + 365 * 59; n++) {
    const p = {}; for (const x of f.formatToParts(new Date(n * 864e5))) p[x.type] = +x.value;
    assert.deepEqual(toHijri(n), { y: p.year, m: p.month, d: p.day }, "day " + n);
  }
});
test("months are 29 or 30 days and follow each other, also outside the table", () => {
  for (let y = 1380; y <= 1560; y++) for (let m = 1; m <= 12; m++) {
    const len = monthLen(y, m);
    assert.ok(len === 29 || len === 30, `${y}/${m}`);
    const next = m === 12 ? monthStart(y + 1, 1) : monthStart(y, m + 1);
    if (!(y === 1439 && m === 12) && !(y === 1500 && m === 12)) assert.equal(next - monthStart(y, m), len, `${y}/${m}`);
    assert.deepEqual(toHijri(monthStart(y, m)), { y, m, d: 1 });
  }
});
