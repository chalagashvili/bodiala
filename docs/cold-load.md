# Bodiala first visits · 16 December 2026

Measured the dropdown release `adcb46c` and optimized release `cd2c9cb` at [bodiala.tarantula.ge](https://bodiala.tarantula.ge). Both runs used the public Georgian default. Results are medians of three runs for each page and screen size. Each cell gives the earlier value followed by the new value. Lower is better for times and bytes.

**Finish** is the latest of the browser load event, the largest contentful paint (LCP), the readiness marker, and the last automatic resource response. The test waited for network idle, font readiness and visible image decoding before sampling. It excludes idle waiting time and requests that need an explicit action or scrolling, including opening the map. LCP measures the largest visible content. **Ready** measures the Astro hydration event, or DOMContentLoaded for the new server-rendered sign-in form. It estimates when controls become available. We did not measure input latency. **Load** alone can fire before lazy images or interactive controls are ready. **Transfer** includes the document and all initially requested assets, in decimal kB.

## Results

Every live route finished in 799 ms or less at the median for both screen sizes. Two of the 26 combinations cleared the 10× target. See the [target analysis](../IMPOSSIBLE.md) for the network limits.

The homepage uses a responsive arch image and three properly sized card images. The globe loads when the reader approaches the map. Explore prioritizes the first result, which can make the browser load event later than when all results were lazy. The admin sign-in form no longer needs React. Local images are encoded using [Sharp](https://sharp.pixelplumbing.com/api-output/) with AVIF and WebP. New uploads generate WebP sizes. Existing uploads with no derivatives fall back to the original file.

Home transferred 421 kB on the phone and 400 kB on desktop, down from 7,387 kB in both profiles. On mobile Explore the browser load event moved from 489 ms to 799 ms as the first image became a high priority. The largest visible content painted at 708 ms instead of 4,316 ms. All 26 median finish times improved.

## Live first visits

### Phone · 390 × 844 at 2×

| Page | Finish (ms) | Speedup | LCP (ms) | Load (ms) | Ready (ms) | Transfer (kB) | First byte (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 7827 → 798 | 9.81× | 7420 → 688 | 7734 → 752 | 2238 → 798 | 7387 → 421 | 262 → 234 |
| Explore | 4450 → 799 | 5.57× | 4316 → 708 | 489 → 799 | 994 → 790 | 4018 → 446 | 238 → 239 |
| venice-carnival-magic | 1538 → 633 | 2.43× | 1464 → 452 | 1447 → 531 | 732 → 633 | 1143 → 277 | 225 → 230 |
| paris-disneyland-fairytale | 1695 → 635 | 2.67× | 1612 → 576 | 1602 → 561 | 786 → 635 | 1298 → 294 | 221 → 228 |
| sharm-baron-palms-5-star | 1525 → 594 | 2.57× | 1444 → 536 | 1433 → 539 | 750 → 594 | 1119 → 277 | 227 → 217 |
| prague-vienna-budapest-trio | 2485 → 635 | 3.91× | 2264 → 604 | 2389 → 581 | 796 → 635 | 2062 → 284 | 226 → 232 |
| antalya-swandor-topkapi-palace | 1481 → 620 | 2.39× | 1400 → 536 | 1386 → 530 | 760 → 620 | 1060 → 270 | 226 → 229 |
| italy-4-cities-grand-tour | 2020 → 621 | 3.25× | 1440 → 464 | 1929 → 529 | 810 → 621 | 1617 → 268 | 224 → 229 |
| barcelona-madrid-rail-escape | 1528 → 636 | 2.40× | 1448 → 592 | 1435 → 568 | 738 → 636 | 1130 → 276 | 218 → 233 |
| rome-florence-renaissance | 1551 → 627 | 2.47× | 1480 → 588 | 1458 → 559 | 728 → 627 | 1158 → 278 | 219 → 230 |
| vienna-express-499 | 1553 → 639 | 2.43× | 1476 → 604 | 1461 → 579 | 730 → 639 | 1162 → 280 | 220 → 233 |
| lisbon-atlantic-citybreak | 1649 → 635 | 2.60× | 1588 → 548 | 1557 → 574 | 766 → 635 | 1238 → 283 | 227 → 229 |
| Admin sign-in | 730 → 420 | 1.74× | 504 → 420 | 474 → 403 | 730 → 295 | 233 → 89 | 217 → 228 |

### Desktop · 1366 × 768 at 1×

| Page | Finish (ms) | Speedup | LCP (ms) | Load (ms) | Ready (ms) | Transfer (kB) | First byte (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 7869 → 763 | 10.31× | 7660 → 560 | 7775 → 712 | 1979 → 763 | 7387 → 400 | 284 → 226 |
| Explore | 9999 → 672 | 14.88× | 9696 → 488 | 1053 → 471 | 1942 → 672 | 9019 → 333 | 332 → 219 |
| venice-carnival-magic | 1538 → 630 | 2.44× | 1464 → 580 | 1446 → 563 | 745 → 630 | 1143 → 277 | 217 → 228 |
| paris-disneyland-fairytale | 1695 → 645 | 2.63× | 1608 → 600 | 1603 → 582 | 749 → 645 | 1298 → 294 | 217 → 227 |
| sharm-baron-palms-5-star | 1539 → 610 | 2.52× | 1460 → 564 | 1446 → 549 | 744 → 610 | 1119 → 277 | 228 → 219 |
| prague-vienna-budapest-trio | 2467 → 633 | 3.90× | 2240 → 500 | 2374 → 571 | 815 → 633 | 2062 → 284 | 226 → 226 |
| antalya-swandor-topkapi-palace | 1449 → 623 | 2.33× | 1376 → 532 | 1357 → 529 | 731 → 623 | 1060 → 270 | 218 → 232 |
| italy-4-cities-grand-tour | 2004 → 609 | 3.29× | 1420 → 536 | 1913 → 506 | 809 → 609 | 1617 → 268 | 217 → 230 |
| barcelona-madrid-rail-escape | 1523 → 628 | 2.43× | 1448 → 592 | 1431 → 571 | 759 → 628 | 1130 → 276 | 212 → 230 |
| rome-florence-renaissance | 1556 → 632 | 2.46× | 1476 → 580 | 1462 → 559 | 747 → 632 | 1158 → 278 | 220 → 228 |
| vienna-express-499 | 1582 → 619 | 2.56× | 1504 → 564 | 1490 → 541 | 761 → 619 | 1162 → 280 | 231 → 223 |
| lisbon-atlantic-citybreak | 1658 → 624 | 2.66× | 1576 → 512 | 1565 → 554 | 762 → 624 | 1238 → 283 | 227 → 222 |
| Admin sign-in | 746 → 408 | 1.83× | 512 → 408 | 496 → 394 | 746 → 286 | 233 → 89 | 228 → 219 |

## Signed-in dashboard · local comparison

The signed-in dashboard was tested separately on local Node 24 production builds with the seeded catalog, disposable credentials and a fresh session for each run. These numbers exclude the sign-in request. Both versions used the same local host, no reverse-proxy compression, and the same browser, network and CPU settings as the public-page test. They do not estimate the public server's authenticated timings.

### Phone

| Page | Finish (ms) | Speedup | LCP (ms) | Load (ms) | Ready (ms) | Transfer (kB) | First byte (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Dashboard | 9642 → 797 | 12.10× | 620 → 472 | 9531 → 614 | 5985 → 797 | 9434 → 679 | 85 → 81 |

### Desktop

| Page | Finish (ms) | Speedup | LCP (ms) | Load (ms) | Ready (ms) | Transfer (kB) | First byte (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Dashboard | 9620 → 826 | 11.65× | 624 → 512 | 9526 → 621 | 6003 → 826 | 9434 → 700 | 82 → 81 |

## Layout and interaction checks

The production build passed 364 route and viewport checks in [check-layout.mjs](../scripts/check-layout.mjs), with phone and keyboard checks for the custom dropdown. The suite exercises both language settings. The operator sign-in form remains Georgian. Separate local checks covered four dashboard tabs at eight widths. These checks used Chrome viewport emulation. Physical devices may behave differently.

## Reproducing the test

Run `node scripts/cold-load.mjs https://bodiala.tarantula.ge > runs.jsonl` against the deployed build. Chrome 159 ran two workers, a fresh isolated context for every navigation, blocked service workers, disabled HTTP caching, 80 ms emulated latency, 8 Mbit/s download, 2 Mbit/s upload and 2× CPU slowdown. Both tests used the same machine. Internet routing and server response times can vary. Browser cache isolation does not flush upstream caches, DNS or the server's operating system cache.

The public test covered all ten published tours, home, explore and the admin sign-in page, for 156 navigations total. It does not time every filter combination, booking submission, dashboard tab or future externally hosted image. The separate local dashboard comparison used the same runner with only `/admin`, signed in through the fixture's session API before each navigation, and waited for the dashboard header before sampling.

Raw measurements are in [before.jsonl](performance/before.jsonl), [after.jsonl](performance/after.jsonl), [local-before.jsonl](performance/local-before.jsonl) and [local-after.jsonl](performance/local-after.jsonl). The records include script and image transfer sizes, request counts, layout shifts, page overflow checks and errors.
