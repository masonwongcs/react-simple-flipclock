// 0.x turned seconds into digits with moment; 1.x uses arithmetic. The columns each
// version shows must match for every length 0.x handled (up to 365 days).
const { test } = require("node:test");
const assert = require("node:assert");
const moment = require("moment");
const { toDigits, durationFor } = require("../build/hooks.js");

const momentDigits = (s) => {
  const f = moment.utc(s * 1000).subtract(1, "days").format("DDDD:HH:mm:ss");
  return [0, 1, 2, 4, 5, 7, 8, 10, 11].map((i) => Number(f[i]));
};
const visible = (digits, d) => (d === "days" ? digits : d === "hours" ? digits.slice(3) : digits.slice(5));

test("digits match 0.x (moment) for every shown column", () => {
  const values = new Set();
  for (let s = 0; s <= 2 * 86400 + 10; s++) values.add(s);
  for (const edge of [3599, 3600, 3601, 86399, 86400, 86401, 100 * 86400, 364 * 86400 + 86399]) values.add(edge);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  while (values.size < 250000) values.add(Math.floor(rand() * 365 * 86400));

  for (const start of values) {
    const d = durationFor(start);
    for (const s of [start, Math.max(0, start - 1)]) {
      assert.strictEqual(visible(toDigits(s), d).join(""), visible(momentDigits(s), d).join(""), `seconds=${s}`);
    }
  }
});

test("days cap at 999 instead of wrapping", () => {
  assert.deepStrictEqual(toDigits(5000 * 86400).slice(0, 3), [9, 9, 9]);
});
