# Ten Homes

One building on fire can burn hundreds. This page finds ten to protect first.

Try it: https://mh87-cloud.github.io/ten-homes/

![One test fire on two maps of the same neighbourhood. An average fire burns 534 buildings today, and 279 with ten of them protected.](cover.png)

In crowded settlements, buildings stand so close that fire moves from one to the next. There is rarely money to protect them all. Ten Homes takes the open map of a real neighbourhood in Kibera, Nairobi, and measures the gaps between 1,041 buildings. Then it finds ten to protect first, for example with brick or plaster on their walls. In its computer test, those ten cut the average fire from 534 buildings to 279. On a windy day, when fire jumps one metre further, they cut it from 1,021 to 532.

**This is an example, not advice. It compares choices. It does not predict fires.**

## What you can do on the page

- Burn the same fire on two maps: today, and with ten buildings protected. Then burn it again on a windy day.
- Pick your own ten and see how they do against the page's ten and against ten picked by chance.
- See why the page's ten work. They stand where the neighbourhood is narrow, so protecting them cuts it into pieces.
- Print the ten on a map, with the gaps to check with a tape measure.
- Type in the gaps you measured, and the page checks its ten again.

## What the test showed

How many buildings an average fire burns, from 2,500 fires on a computer. On the windy day, fire jumps one metre further.

| Which ten are protected | Normal day | Windy day |
|---|---|---|
| None | 534 | 1,021 |
| The ten this page picks | 279 | 532 |
| Ten picked for normal days only | 264 | 928 |
| Ten by the textbook method, called betweenness | 402 | 887 |
| Ten picked by chance | 503 | 980 |
| The ten with the most close neighbours | 517 | 995 |

With other fires, an average moves by about 12. Fires of 500 buildings or more happen 68 times in 100 today, and 9 times in 100 with the ten protected.

The page's ten also beat the other ways when things go wrong. If protection holds only half the time, an average fire burns 426 buildings with them and 459 with the textbook method. On a map with every gap up to a metre too long or too short, by chance, it burns 286 with them and 448 with the textbook method.

## Run it

Open `index.html` in a browser. There is nothing to install, no server and no account. After the first visit, the live page also opens without internet.

To check the numbers, press "Run the test again" on the page. With Node, run `node test.js`.

## How it works

1. The page measures the gap between the walls of every pair of neighbouring buildings.
2. A fire starts in one building, picked by chance. The chance that it crosses a gap comes from a study: 97% at 1 metre, 52% at 2 metres and 5% at 3 metres.
3. To pick the ten, the page burns 800 practice fires. It stores each fire as a network: which building would light which. Protecting a building spares every building that the fire can only reach through it. Tarjan's method for cut points finds all of those in one walk, so a single pass scores all 1,041 buildings at once. The test checks this quick count against fires that really burn on the map. The page picks the best one and counts again, until it has ten. Then it swaps each of the ten for a better one, for as long as that helps.
4. A list that is good on a normal day can fail in the wind. So the page does the swaps once more, on four kinds of day: a normal one, one where protection holds only half the time, and two where fire jumps half a metre or a whole metre further.
5. The results come from other fires, which were not used to pick the ten. Every choice of ten meets the same fires with the same luck. The textbook method and the close neighbours get four tries each, and the table shows their best.

## Limits

- The test assumes open doors and windows, and nobody fighting the fire.
- In the test, a protected building never catches fire from a neighbour and never passes fire on. No real wall is that good. If protection holds only half the time, the average is 426, not 279.
- If wind makes fire jump half a metre further, 874 becomes 375. At one metre further, 1,021 becomes 532. Both distances are assumptions, not measurements.
- The chance that fire crosses a gap comes from Cape Town. It was not checked for Kibera.
- Flying embers are left out. In the test, fire never crosses a gap of more than 4 metres.
- The map is drawn from the air and can be wrong by about a metre. With every gap up to a metre too long or too short, by chance, 605 becomes 286. The list still asks for a tape measure.
- The map doesn't say which buildings are homes, what they are built of, or who lives there.
- There may be a better ten that the page did not find.
- Doors and windows stay the weak points of a protected building. Nobody should block a path that people need to escape.

## Files

| File | What is in it |
|---|---|
| `index.html`, `style.css`, `app.js` | The page |
| `core.js` | The sums: gaps, fires, and how the ten are picked |
| `test.js` | The test. `node test.js save` writes its numbers into `results.js` |
| `results.js` | The numbers that the page shows |
| `kibera.js` | The map: 1,041 buildings, corners rounded to 10 cm |
| `make-map.js` | Makes `kibera.js` from an OpenStreetMap download |
| `sw.js` | Keeps a copy of the page for use without internet |
| `cover.png` | The picture at the top |

## Sources

- Map: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), as it stood on 26 December 2026. The map data in `kibera.js` is available under the Open Database License.
- Chance that fire crosses a gap: Wang, Gibson, Beshir and Rush, [Fire Technology, 2021](https://doi.org/10.1007/s10694-020-01075-w).
- Ways to protect a building: Global Shelter Cluster, [Fire Risk Reduction Guidance, 2023](https://s3.eu-west-1.amazonaws.com/sheltercluster.org/public/docs/GSC-Fire-Risk-Reduction-Guidance.pdf), and [Fire Safety Research Institute, 2026](https://fsri.org/research-update/kindling-flames-completes-informal-settlement-fire-experiments).
- The fires in Imizamo Yethu, March 2017: [City of Cape Town](https://www.capetown.gov.za/media-and-news/out-of-the-ashes-comes-a-far-better-imizamo-yethu/).
