/* tides.js: the arithmetic a tide-predicting machine does in brass.
 *
 * The tide at a harbour is a sum of simple waves. How fast each wave turns is
 * set by the sky and is the same everywhere. How tall it is, and how late it
 * arrives, belongs to the harbour and has to be measured.
 *
 * Works as a plain <script> (window.Tides) and as a CommonJS module.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Tides = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEG = Math.PI / 180, DAY = 864e5, J2000 = Date.UTC(2000, 0, 1, 12);

  /** Mean longitudes, in degrees, of the things that move the sea. */
  function sky(ms) {
    const T = (ms - J2000) / DAY / 36525;
    return {
      hour: 15 * ((ms % DAY + DAY) % DAY) / 36e5, // how far Earth has turned since midnight UTC
      s: 218.3164477 + 481267.88123421 * T, // Moon
      h: 280.46646 + 36000.76983 * T, // Sun
      p: 83.3532465 + 4069.0137287 * T, // Moon's closest point
      N: 125.04452 - 1934.136261 * T, // where the Moon's path crosses the Sun's
    };
  }

  // turn:  where the wheel points, from the sky.
  // node:  the Moon's orbit tilts back and forth over 18.6 years, which nudges
  //        each lunar wheel's size (first number pair) and timing (last).
  // moon:  how much of the wheel is the Moon's doing. The rest is the Sun's.
  const WHEELS = [
    { id: 'M2', turn: (a) => 2 * (a.hour - a.s + a.h), node: [1, -.037, -2.1], moon: 1, about: 'The Moon passing over, twice a lunar day' },
    { id: 'S2', turn: (a) => 2 * a.hour, node: [1, 0, 0], moon: 0, about: 'The Sun passing over, twice a day' },
    { id: 'N2', turn: (a) => 2 * a.hour - 3 * a.s + 2 * a.h + a.p, node: [1, -.037, -2.1], moon: 1, about: 'The Moon coming nearer and going farther each month' },
    { id: 'NU2', turn: (a) => 2 * a.hour - 3 * a.s + 4 * a.h - a.p, node: [1, -.037, -2.1], moon: 1, about: 'The Sun tugging the Moon’s orbit out of shape' },
    { id: 'L2', turn: (a) => 2 * a.hour - a.s + 2 * a.h - a.p + 180, node: [1, -.037, -2.1], moon: 1, about: 'N2’s partner: the Moon speeding up when near, slowing when far' },
    { id: 'K2', turn: (a) => 2 * (a.hour + a.h), node: [1.024, .286, -17.7], moon: .683, about: 'The tilt of the Moon and Sun, twice a day' },
    { id: 'K1', turn: (a) => a.hour + a.h + 90, node: [1.006, .115, -8.9], moon: .683, about: 'The tilt of the Moon and Sun, once a day' },
    { id: 'O1', turn: (a) => a.hour - 2 * a.s + a.h - 90, node: [1.009, .187, 10.8], moon: 1, about: 'The tilt of the Moon, once a day' },
    { id: 'P1', turn: (a) => a.hour - a.h - 90, node: [1, 0, 0], moon: 0, about: 'The tilt of the Sun, once a day' },
    { id: 'Q1', turn: (a) => a.hour - 3 * a.s + a.h + a.p - 90, node: [1.009, .187, 10.8], moon: 1, about: 'The Moon’s tilt and its distance together' },
    { id: 'M4', turn: (a) => 4 * (a.hour - a.s + a.h), node: 'M2 twice', moon: 1, about: 'The Moon’s wave dragging on a shallow sea floor' },
    { id: 'SA', turn: (a) => a.h, node: [1, 0, 0], moon: 0, about: 'The seasons: warm water, wind and air pressure, once a year' },
  ];

  /** Angle and size of every wheel at a moment. Angle 0 is the top. */
  function wheels(harbour, ms) {
    const a = sky(ms), N = a.N * DEG;
    return WHEELS.map((w, i) => {
      const [size, late] = harbour.waves[i];
      let f, u;
      if (w.node === 'M2 twice') { f = (1 - .037 * Math.cos(N)) ** 2; u = -4.2 * Math.sin(N); }
      else { f = w.node[0] + w.node[1] * Math.cos(N); u = w.node[2] * Math.sin(N); }
      return { angle: (w.turn(a) + u - late) * DEG, size: size * f };
    });
  }

  /** Share of a wheel left when the Moon and/or the Sun is taken away. */
  const share = (w, moon, sun) => (moon ? w.moon : 0) + (sun ? 1 - w.moon : 0);

  /** Metres above mean sea level. `gain` scales each wheel, 0 being unhooked. */
  function height(harbour, ms, gain) {
    return wheels(harbour, ms).reduce((sum, w, i) => sum + (gain ? gain[i] : 1) * w.size * Math.cos(w.angle), 0);
  }

  /** High and low waters between two moments. */
  function turns(harbour, from, to, gain) {
    const out = [], step = 6 * 6e4, H = (t) => height(harbour, t, gain);
    let a = H(from - step), b = H(from);
    for (let t = from; t <= to; t += step) {
      const c = H(t + step);
      if ((b > a && b >= c) || (b < a && b <= c)) {
        const bend = a - 2 * b + c, at = t + (bend ? step * (a - c) / (2 * bend) : 0);
        out.push({ t: at, h: H(at), high: b > a });
      }
      a = b; b = c;
    }
    return out;
  }

  /** 0 new, .25 first quarter, .5 full, .75 last quarter (from mean motion). */
  function phase(ms) { const a = sky(ms), d = (a.s - a.h) / 360; return d - Math.floor(d); }

  // Wheel settings from NOAA, in the order of WHEELS: [metres, degrees].
  const HARBOURS = [
    { id: '8443970', name: 'Boston, Massachusetts', zone: 'America/New_York',
      about: 'Two big tides a day, nearly all Moon.',
      waves: [[1.371, 109.2], [0.208, 146.2], [0.305, 76.7], [0.066, 84], [0.068, 160.4], [0.059, 146.1], [0.143, 205.6], [0.116, 187.1], [0.047, 204.8], [0.019, 172.1], [0.023, 29], [0.049, 136.3]] },
    { id: '8410140', name: 'Eastport, Maine', zone: 'America/New_York',
      about: 'At the mouth of the Bay of Fundy. The sea can rise more than six metres.',
      waves: [[2.648, 98.4], [0.415, 138.8], [0.542, 67], [0.125, 73.6], [0.157, 141], [0.116, 138.3], [0.155, 195.5], [0.118, 176.3], [0.051, 196.4], [0.021, 157.9], [0.058, 84.8], [0.01, 171.5]] },
    { id: '8729840', name: 'Pensacola, Florida', zone: 'America/Chicago',
      about: 'Almost no twice-a-day tide. One small high, one small low.',
      waves: [[0.017, 172.1], [0.005, 175.9], [0.003, 195.9], [0.001, 173.1], [0.001, 163.9], [0.006, 186.2], [0.125, 58.2], [0.122, 47.9], [0.037, 63.8], [0.026, 37.9], [0.002, 320], [0.113, 150.4]] },
    { id: '9414290', name: 'San Francisco, California', zone: 'America/Los_Angeles',
      about: 'Two tides a day that never match.',
      waves: [[0.576, 208.2], [0.137, 216.2], [0.122, 183.2], [0.026, 189.9], [0.018, 229.6], [0.04, 206], [0.37, 225.4], [0.23, 208.4], [0.114, 222.1], [0.041, 202.4], [0.022, 136.8], [0.044, 200.2]] },
    { id: '9447130', name: 'Seattle, Washington', zone: 'America/Los_Angeles',
      about: 'Once-a-day and twice-a-day waves of nearly equal strength.',
      waves: [[1.063, 10.8], [0.268, 36.8], [0.214, 341.1], [0.044, 355.5], [0.049, 58.7], [0.079, 37.7], [0.834, 276.8], [0.459, 254.6], [0.257, 276.2], [0.073, 248.9], [0.021, 200.7], [0.07, 283.2]] },
    { id: '9455920', name: 'Anchorage, Alaska', zone: 'America/Anchorage',
      about: 'The biggest tides in the United States.',
      waves: [[3.505, 105.2], [0.977, 147.4], [0.597, 79.2], [0.172, 82.3], [0.211, 125.2], [0.271, 138.1], [0.671, 342.1], [0.371, 325], [0.176, 340.9], [0.06, 330.6], [0.271, 80.7], [0.096, 217.4]] },
    { id: '1612340', name: 'Honolulu, Hawaii', zone: 'Pacific/Honolulu',
      about: 'Mid-ocean, where the tide is barely knee deep.',
      waves: [[0.171, 59.4], [0.056, 54.7], [0.033, 48.8], [0.007, 56], [0.004, 49.3], [0.016, 45.7], [0.149, 226.8], [0.081, 215.9], [0.045, 224.9], [0.014, 209.6], [0.001, 195.3], [0.048, 177.7]] },
  ];

  return { WHEELS, HARBOURS, sky, wheels, share, height, turns, phase };
});
