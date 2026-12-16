# 16 December 2026 · Tenfold faster first visits

The request was to “make the website speed and page load with all finished 10x faster!! all pages!!” with an empty browser cache. The redesign needed to preserve the Positano arch, Georgian type, 3D scrolling, custom dropdowns and booking flow on phones, tablets and smaller desktops.

## Acceptance check

For every screen and page, divide median finish time for `adcb46c` by median finish time for `cd2c9cb`. The target required each ratio to reach 10. On the live site, 2 of 26 page and screen combinations met that target. All 26 improved, with speedups ranging from 1.74× to 14.88×. The slowest new median was 799 ms. The separate local dashboard runs are excluded from that count.

## Limiting factors

For 20 combinations, one tenth of the baseline finish time was already below the measured median time to the first byte of HTML. For example, the phone sign-in page would need to finish in 73 ms. HTML started arriving after 228 ms and the page finished in 420 ms, with no client JavaScript. The measurement includes 80 ms of emulated network latency. Further compression alone cannot meet those time budgets on this connection.

The other remaining costs include the first photo, Georgian fonts, script transfer and hydration for interactive pages. A useful next experiment would compare response times from a server closer to customers in Georgia, then remeasure the same routes. This result describes one test environment and does not establish an absolute speed limit.

The [full report](docs/cold-load.md) includes the test settings, timing definitions, individual results and raw observations. The signed-in dashboard used local seeded data to keep customer information out of the benchmark.
