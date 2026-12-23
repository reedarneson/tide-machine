# Tide Machine

A brass machine that predicts the tide, one wheel for each pull of the Moon and
Sun.

![Twelve brass gears raise and lower pulleys along one red cord, which moves a pen drawing Boston's tide on a roll of paper](docs/machine.jpg)

Open `index.html` in a browser. There is nothing to install or build. It starts
at the present moment, so the pen shows about where the sea is now.

## How it works

The tide is a sum of simple rhythms: the Moon passing over, the Sun passing
over, the Moon swinging nearer and farther, and so on. Each one gets a wheel.

- How **fast** a wheel turns is set by the sky, and is the same everywhere.
- How **big** its throw is, and how **late** it runs, belongs to the harbour and
  has to be measured.

One cord runs over and under all twelve pulleys. Push a pulley an inch and it
takes up two inches of cord, so the pen at the end moves by twice the total of
everything. The drawing is to scale: the pen is only ever where the cord puts it.

Lord Kelvin had the first of these built in the 1870s. The United States used
one with 37 wheels, nicknamed Old Brass Brains, until 1965.

## Things to try

- Turn the crank. One turn is twelve hours, forwards or back.
- Take away the Moon, or the Sun. Two of the wheels belong to both, about
  two-thirds Moon and one-third Sun, so they shrink instead of stopping.
- Click a single wheel to unhook it.
- Compare Boston with Pensacola.

![The Moon removed partway through. The pen line goes nearly flat while a dashed line shows the real tide](docs/no-moon.jpg)

## Is it right?

Checked hour by hour against NOAA's official predictions for two fortnights,
starting 20 December 2026 and 15 June 2027. This is the worse of the two for
each harbour:

| Harbour | Typical error | Worst error | Range of the tide |
| --- | --- | --- | --- |
| Boston | 5 cm | 13 cm | 4.1 m |
| Eastport | 9 cm | 22 cm | 7.3 m |
| Pensacola | 5 cm | 9 cm | 0.7 m |
| San Francisco | 4 cm | 12 cm | 2.7 m |
| Seattle | 9 cm | 26 cm | 5.2 m |
| Anchorage | 34 cm | 143 cm | 10.9 m |
| Honolulu | 1 cm | 4 cm | 0.9 m |

NOAA adds up more waves than I have wheels. Anchorage suffers most, because its
shallow inlet bends the tide in ways that take many small wheels to follow.

**Please don't navigate by it.** Use
[NOAA's own tables](https://tidesandcurrents.noaa.gov/tide_predictions.html).
Heights are measured from average sea level, not the low-water mark that charts
use, and nothing here knows about today's weather.

## Files

- `tides.js`: the astronomy, the wheels, the harbours
- `index.html`: the machine
- `test/`: `npm test` (Node 18 or later, no dependencies)
- `test/noaa/`: wheel settings and predictions downloaded from
  [NOAA CO-OPS](https://tidesandcurrents.noaa.gov/) in December 2026

---

Made by Claude in December 2026, over Reed's Christmas break.
