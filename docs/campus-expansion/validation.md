# Recovery and acceptance checks | 2026-12-08

Local release-build API on loopback, backed by the existing Docker volume. Production tested independently. "PASS" for a refusal means the interface avoided an unsafe or misleading answer; it is not proof of a successful walk. Fixture tests describe software behavior, not new field observations.

## Requested scenarios

Columns: origin to destination; resolved destination building / room / entrance ID (dash = absent/not applicable); outdoor result (provider, distance in metres, duration in seconds, geometry); indoor result; disposition. No travel metrics or geometry where no successful outdoor request exists. A "point" is a vertex of a GeoJSON LineString, not an independently measured waypoint.

| # | Origin to destination | Building / room / entrance | Outdoor result | Indoor result | Status |
|---|---|---|---|---|---|
| 1 | Center Hall to FAH 1100 | fah / fah-1100 / fah-west | HTTP 200, Valhalla, 627 m, 444 s, 41 points | Outdoor preview; no verified room path | PASS |
| 2 | Sixth College to Center Hall 315 | no verified room or entrance | Choose a constituent origin; no unrelated classroom substituted | Unavailable | BLOCKED |
| 3 | Geisel Library to Price Center | price-center / - / price-center-east-main | HTTP 200, Valhalla, 217 m, 153 s, 25 points | Not needed for preview | PASS |
| 4 | Mandeville Center to APM | apm / - / apm-main | HTTP 200, Valhalla, 204 m, 144 s, 12 points | Not initiated | PASS |
| 5 | Muir College to Health and Wellness | triton-health-wellness / - / - | Choose constituent origin; no eligible clinical endpoint | No indoor directions | BLOCKED |
| 6 | Sixth College to Optometry | triton-health-wellness / - / - | Correct service parent; choose origin; no eligible door | No clinic-room location | BLOCKED |
| 7 | Seventh College to Alumni and Welcome | triton-alumni-welcome / - / - | No verified college arrival or destination door | Not initiated | BLOCKED |
| 8 | Eighth College to Franklin Antonio Hall | fah / - / fah-west | College is not a specific origin | Not initiated | BLOCKED |
| 9 | Price Center to Panda Express | price-center / - / price-center-east-main | Same outdoor endpoint: no separate route requested | Tenant pc-panda-express resolved; no corridor route asserted | PASS (resolver) |
| 10 | Opposite approaches to a multi-door building | fixture / - / east or west | Synthetic provider, approach changes selected door; not a campus distance/ETA | Additional fixture checks indoor + vertical cost | PASS (fixture); real doors BLOCKED |
| 11 | Source-backed upper floor (CENTR 224B and CENTR 224C) | Center Hall candidates / staging only / - | Not promoted, no app route for this case | Separate official classrooms on level 2 in local review; no verified public corridor | BLOCKED |
| 12 | Step-free request to fixture building | fixture / - / none eligible | Refused, not an equivalent walking route | No stairs recommended | PASS (constraint) |
| 13 | Restricted/closed door to fixture building | fixture / - / none eligible | Excluded even when fallback coordinates supplied | Not initiated | PASS (fixture) |
| 14 | Explicit nonexistent/unverified room query | FAH 9999 or CENTR 315 / - / - | Search returns no match; COA 117 remains separately searchable | Not initiated | PASS |
| 15 | Provider unavailable, Center Hall to FAH | fah / fah-1100 / fah-west | Production HTTP 502 PROVIDER_CONFIGURATION; zero geometry. Provider failure paths also exercised in automated tests | No live navigation | PASS (error handling); production BLOCKED |
| 16 | Deny current-location permission | device / - / - | Headless Chromium: permission-required state, manual origin remains available | Not initiated | PASS (browser) |
| 17 | Replace origin during an active request | request fixture; separate mobile browser change to Mosaic | Cancelled request cannot cancel replacement; browser issued new real request after origin change | No prior guidance reused | PASS (unit + browser) |
| 18 | Device progressing to fixture endpoint | synthetic route / - / - | Fresh on-route progress compared with 120 s and 30 s cutoffs; no live ETA claimed | Preview, then prioritized entrance; no auto-confirmation | PASS (fixture) |
| 19 | Imprecise or off-route location near fixture building | synthetic route / - / - | Poor fixes do not establish progress | No false arrival | PASS (fixture) |
| 20 | User confirms entry, then destination reached | selected room in mobile browser | No additional outdoor route needed | Distinct manual entered/reached states | PASS (browser) |

All three live successes above returned provider=valhalla and isEstimated=false with positive metrics. None proves the route terminates at a surveyed public door. Reproduce cases 1-9 using `node scripts/campus-data/test-route-matrix.mjs http://127.0.0.1:3000` against a running local Next server.

## Screenshot findings

- Disconnected production: server-side provider configuration missing; not a room lookup or polyline decoding error. No attempt to route through a public demo service or the developer's Mac.
- Distance without route: an explicitly labeled estimate is separate from a provider route; estimates do not produce a route line or activate indoor navigation.
- Wrong classroom: strict building-and-room matching precedes fuzzy discovery; querying CENTR 315 yields no unrelated room. Search and origin changes invalidate prior results.
- Ambiguous starting point: College selection opens constituent choices. A confirmed starting point changes the API request; unmapped constituents stay unavailable.

## Checks and limits

The regression suite, GIS/indoor validation and local Valhalla health fixture were exercised. The official dataset audit completed 267 checks with six existing alias/co-location warnings; those warnings are not verified merges. The remote-only readiness check rejected the loopback provider as expected. Mobile Chromium at 390 x 844 rendered one map canvas, no horizontal overflow, and supported permission denial, origin change and manual handoff. Physical iPhone, mobile Safari, real GPS approach, working remote HTTPS route, verified step-free route, and surveyed indoor corridor walk: **NOT TESTED**.

Source snapshots, private review exports and diagnostics are not historical trials and must not be published as field-study evidence.

Final checks: `npm test` **122 passed, 0 failed**; `git diff --check` clean; GIS, indoor-data and local Valhalla checks passed. The final optimized production build passed with `npm run build -- --webpack`, including the walking API and both MapLibre module routes. Its API was exercised again for rows 1-9. A repeat default Turbopack build was stopped while macOS was fetching offloaded dependencies; no compiler error was observed. The original dependency directory was restored after validation. Nothing was staged or deployed.

## Review scope

- Interface: `app/page.js`, `app/navigation/NavigationClient.jsx`, `components/MapView.jsx`, `components/EntranceHandoff.jsx`. The map remains MapLibre, not an iframe. Capacitor still hosts the HTTPS web app (local development override supported). Existing iOS location-in-use and local network usage strings are present. The handoff uses browser geolocation, not a new native location plugin. Xcode project and signing unchanged.
- Catalog: `data/campus/{buildings,entrances,housing,places,rooms,tritonCenter}.js`; `lib/campus/{collegeInventory,coverageReport,destinationIntelligence,resolver,searchDocuments}.js`; `lib/campus/import/normalizeEntranceFeature.js`, `lib/campus/indoor/approach.mjs`, `lib/navigation.js` and `lib/searchIndex.js`. The application reads the repository catalog; it does not query a new Supabase database.
- Routing: `app/api/routes/walking/route.js`, `services/routingService.mjs`, `services/routing/valhallaProvider.mjs`, `lib/routing/{chooseEntrance,providerBudget}.mjs`. The API still owns the provider connection.
- Review pipeline: `.github/workflows/campus-data-audit.yml`, `package.json`, and `scripts/campus-data/` (README, common, comparison, bounded GIS fetch, room-parent reconciliation, validation, directory staging, inventory, anchor audit, route matrix). New reports are under `docs/campus-expansion/`; generated source data is ignored.
- Regression tests: `tests/{campusResolver,campusExpansion,valhallaProvider}.test.mjs`. The pre-existing Coalition report, direct-line estimate helper and its test were already present in this working tree. No signed iOS project, poster, paper or field-test workbook was changed.
