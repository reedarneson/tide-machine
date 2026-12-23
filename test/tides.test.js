const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../tides.js');
const noaa = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, 'noaa', f), 'utf8'));
const boston = T.HARBOURS[0];

// NOAA adds up 37 waves or more; this machine has 12. Allow for the ones left out.
// Pensacola fares worst for its size: it has a twice-a-year wave with no wheel here.
for (const h of T.HARBOURS) test(`${h.name}: agrees with NOAA for two fortnights`, (t) => {
  for (const start of ['20261220', '20270615']) {
    const rows = noaa(`${h.id}-${start}.json`).predictions;
    assert.equal(rows.length, 337);
    let square = 0, worst = 0, lo = Infinity, hi = -Infinity;
    for (const r of rows) {
      const theirs = +r.v, d = T.height(h, Date.parse(r.t.replace(' ', 'T') + 'Z')) - theirs;
      square += d * d; worst = Math.max(worst, Math.abs(d)); lo = Math.min(lo, theirs); hi = Math.max(hi, theirs);
    }
    const typical = Math.sqrt(square / rows.length), range = hi - lo;
    t.diagnostic(`${start}: typically ${(typical * 100).toFixed(1)} cm, at worst ${(worst * 100).toFixed(1)} cm, of ${(range * 100).toFixed(0)} cm`);
    assert.ok(typical / range < 0.08, `${typical / range}`);
  }
});

test('wheel settings are the ones NOAA publishes', () => {
  for (const h of T.HARBOURS) {
    const theirs = Object.fromEntries(noaa(`${h.id}-harcon.json`).HarmonicConstituents.map((c) => [c.name, c]));
    T.WHEELS.forEach((w, i) => assert.deepEqual(h.waves[i], [theirs[w.id].amplitude, theirs[w.id].phase_GMT]));
  }
});

test('wheels turn at the speeds NOAA publishes', () => {
  const speeds = Object.fromEntries(noaa('8443970-harcon.json').HarmonicConstituents.map((c) => [c.name, c.speed]));
  const t = Date.UTC(2026, 11, 23, 3), hours = 6;
  const a = T.sky(t), b = T.sky(t + hours * 36e5);
  for (const w of T.WHEELS) assert.ok(Math.abs((w.turn(b) - w.turn(a)) / hours - speeds[w.id]) < 1e-4, w.id);
});

test('the Moon alone plus the Sun alone is the whole tide', () => {
  const only = (m, s) => T.WHEELS.map((w) => T.share(w, m, s));
  for (let i = 0; i < 100; i++) {
    const t = Date.UTC(2026, 0, 1) + i * 1e7;
    assert.ok(Math.abs(T.height(boston, t, only(1, 0)) + T.height(boston, t, only(0, 1)) - T.height(boston, t)) < 1e-9);
  }
});

test('high and low waters alternate, about 6.2 hours apart in Boston', () => {
  const w = T.turns(boston, Date.UTC(2026, 11, 20), Date.UTC(2027, 0, 3));
  const gap = (w.at(-1).t - w[0].t) / (w.length - 1) / 36e5;
  assert.ok(Math.abs(gap - 6.21) < .05, `${gap}`);
  w.slice(1).forEach((x, i) => assert.notEqual(x.high, w[i].high));
});

test('moon phases land on almanac dates', () => {
  // Full moon 24 Dec 2026 01:28 UTC; mean motion can be over half a day out.
  assert.ok(Math.abs(T.phase(Date.UTC(2026, 11, 24, 1)) - .5) < .03);
  // New moon 6 Jan 2000 18:14 UTC.
  const p = T.phase(Date.UTC(2000, 0, 6, 18));
  assert.ok(Math.min(p, 1 - p) < .03);
});
