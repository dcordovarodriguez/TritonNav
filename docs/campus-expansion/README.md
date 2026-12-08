# TritonNav campus expansion | local acceptance report | 2026-12-08

**Disposition: local prototype improved; not ready to release as campus-wide or accessible navigation.** No deployment, production credentials, new server, database migration, tile rebuild or research-data change. See [sources and reuse](sources.md) and [test matrix](validation.md).

## Inventory and database diff

Starting point: the existing dirty `fix/campus-route-estimates` worktree at `7d04157`, including its prior Coalition arrival-point and fallback work. Counts below are records in that working tree, not a campus census.

| Entity | Before | After | Interpretation |
|---|---:|---:|---|
| Building catalog | 62 | 66 | Includes one legacy college marker and one now-relocated facility; not 66 confirmed operating buildings. |
| Rooms and spaces | 42 | 42 | 19 have historically source-backed floor records; those are not 19 verified indoor paths. |
| Public entrance records verified for their **own** building | 0 | 0 | 24 outdoor records both before and after. Nearby Glass Center point must not be certified as a Coalition door. |
| Individually typed restaurant places | 0 | 3 | Panda Express, Curry Up Now, Santorini Greek Island Grill, children of Price Center. Six pre-existing food utility records counted separately. |
| New services/venues under Triton Center parents | 0 | 10 | Does not add ten buildings. |

**Added physical parents:** Triton Health and Wellness Building, Triton Administrative Services Building, Triton Alumni and Welcome Center (opening confirmed), The Forum (overall access not verified). GIS IDs 977, 976, 971 and 972, respectively; GIS says Active *and* Construction. Retain both the snapshot evidence and newer occupancy announcements. None received an invented door.

**Children/relocations:** Student Health Services, Optometry, Pharmacy and physical therapy resolve to Health and Wellness; Teaching and Learning Commons, Triton Transfer Hub, Global Initiatives and Student First Stop to Administrative Services. Jacobs Celebration Hall and Strauss Family Gallery resolve to The Forum; gallery upcoming. Old Student Health aliases point to the new service, not the old coordinates. No facility was deleted or declared closed merely because a source row disappeared.

**Residential links repaired:** Alianza/Umoja at Marshall, Podemos/Sankofa at Eighth, Rya/Vela at Pepper Canyon West. Existing building IDs reused. No imported list of private residential rooms.

**Staging, not app coverage:** 613 point records, 594 footprints; 605 points have both Active and Operational source flags. Across the full query envelope 56 match a catalog candidate and 557 require review as unmatched. In the narrower comparison envelope: 598 points, 542 name-unmatched. The 161 classroom rows include 134 active Registrar classroom/lecture-hall rows; 148 join to media. 107 room rows link to a local building and 54 do not. 104 eligible rows are not already in the classroom catalog. In the current snapshot only 17 rows are listed under Coalition/Malk; the app retains its older 19 rather than silently deleting two rooms. Compare Registrar Code as well as facility room label (e.g. MALK B90 vs EB90). No CENTR 315 in the export. This does not prove a room does not physically exist.

## College coverage

The local inventory also separates room candidates by parent status: 75 new rows have a resolved local building and pass use review, 30 match a current room, 54 still need a parent, and two require public-use review (161 total). The larger figure of 104 candidate classrooms includes rows that cannot yet be promoted. GIS independently distinguishes three numbered Keeling apartment facility records; the catalog still groups them. That group is not evidence of three verified doors.

Counts are reproducible from `campus-data:inventory`. “Known active” counts explicit active/operational catalog statuses; a zero is *not* an empty college. Membership uses explicit association IDs, housing links, college labels and districts, not a legal boundary or administrative ownership. Residential, academic, admin and dining columns count primary type tags only; mixed-use facilities can be underrepresented. “Routable” means the resolver supplies an outdoor coordinate, not that every door is correct.

| College | Linked buildings | Known active | Res. tagged | Academic tagged | Admin tagged | Dining tagged | Sourced rooms | Verified public doors | Routable buildings | Need door check |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Revelle | 8 | 0 | 4 | 2 | 1 | 0 | 0 | 0 | 8 | 8 |
| John Muir | 8 | 0 | 4 | 0 | 1 | 0 | 0 | 0 | 8 | 8 |
| Thurgood Marshall | 5 | 4 | 2 | 0 | 0 | 0 | 19 | 0 | 2 | 5 |
| Earl Warren | 6 | 0 | 2 | 0 | 0 | 1 | 0 | 0 | 6 | 6 |
| Eleanor Roosevelt | 7 | 0 | 5 | 0 | 1 | 0 | 0 | 0 | 7 | 7 |
| Sixth | 5 | 0 | 3 | 0 | 0 | 1 | 0 | 0 | 5 | 5 |
| Seventh | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Eighth | 2 | 2 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |

Expected/discovered colleges: **8/8**. Fully verified active-facility inventories: **0/8**. Residential maps are better than the runtime catalog: Revelle shows eight halls plus Keeling as a group; Muir four named residential destinations; Warren nine; ERC fourteen; Sixth four; Seventh thirteen; Eighth five named neighborhood buildings. Marshall identifies two residential towers among its mixed-use buildings. No assumption about the physical subdivision of Keeling or whether every mapped building is residential/operating. Seventh's zero linked IDs is a high-priority reconciliation gap, not an absence of housing.

## Refresh and review

1. Run `npm run campus-data:audit` manually. Snapshot the bounded GIS service and public classroom/AV worksheets, validate coordinates and unique IDs, reconcile room parents and present differences. Source failures stop the refresh, not the application.
2. Run `npm run campus-data:directories` and `npm run campus-data:inventory`. Dining/HDH changes are local review candidates. Only HTTPS sources, no auth scraping or reused contacts. The automated Actions job is opt-in (source-owner authorization required); do not enable it by default.
3. Inspect ignored `data/campus/imports/generated/ucsd/review/inventory.json`: full local building, room/floor, entrance and service inventories; college members/counts; all bounded GIS candidates; new/changed names, positions and lifecycle flags; staged room/parent conflicts and unknowns. Dated normalized snapshots retain footprints. Absence is not closure. Never treat a match by alias as permission to replace higher-confidence data.
4. Obtain licensing, confirm physical identity, entrances and public access with Facilities/HDH, then promote reviewed records through the existing repository data layer in a separate reviewed change. Existing [GIS requirements](../gis-data-requirements.md) and indoor data remain functional without new snapshots. No Supabase required for this catalog.

## Pedestrian and indoor guidance

Run `node scripts/campus-data/check-anchor-gaps.mjs` against the local OSM graph. All 24 records correlate to at least one pedestrian edge. Four have offsets over 15 m: **Center Hall 58 m**, Warren Lecture Hall 25 m, Peterson 19 m, Mosaic 16 m. Local JSON includes OSM way IDs. Inspect sidewalks, crosswalks, stairs, ramps, bridges, gates, courtyard access and construction *on site* before making any edit. No verified new edge, shortcut or closure; no active network edits. Do not infer connectivity across a wall or lawn.

Verified, public, open, room-compatible entrance candidates compete by pedestrian ETA. Two requests at a time; a 32-entry, 30-second browser cache. Compare outdoor + indoor + vertical + access costs only when all comparable candidates have documented components. Otherwise compare outdoor ETA and disclose what's missing. Time-restricted doors with no evaluated hours are excluded. Existing provisional arrivals are outdoor previews, not verified doors. Step-free requests fail closed while graph/access evidence is missing.

Indoor state follows selection, outdoor route, approach, near endpoint, confirmed inside, then confirmed destination. A fresh device fix with accuracy at most 30 m must project near the route. At 120 s the sheet previews arrival; at 30 s it emphasizes the endpoint. Poor/off-route or stale fixes do not assert arrival. Manual entry works for a chosen campus origin; a separate action confirms destination reached. Preserve posted floor labels, including B. No exact indoor GPS, universal indoor ETA, verified elevator wait, or unsupported turn instructions. Current indoor graph: one Geisel transfer placeholder, zero verified floor graphs or public corridor routes.

## Production gate

Production POST for the Center Hall/FAH anchors returned **502 PROVIDER_CONFIGURATION**; Vercel project metadata contained no production Valhalla base URL. The failure precedes DNS/TLS and graph lookup. No authorized remote host identified. Existing Docker container `tritonnav-routing` started without a rebuild and serves only loopback port 8002; uses a named volume. Preserve its data, do not replace it blindly with a bind-mounted Compose recreation.

Prefer a UCSD-managed Linux VM: 2 vCPU / 4 GiB / 20 GB persistent disk minimum planning budget; 4 / 8 / 40 preferred for staged rebuild + rollback. Use the existing campus-only PBF with a modest boundary buffer; do not download California. Validate edge coverage and checksums after a refresh. For external hosting, [DigitalOcean Basic](https://www.digitalocean.com/pricing/droplets) lists roughly $24/month (2/4) or $48/month (4/8) before backups and other charges; no purchase. Keep port 8002 private. Allow HTTPS 443 at an authenticated, rate-limited reverse proxy; restrict SSH to approved admin paths. Use server-only Vercel `VALHALLA_BASE_URL` and paired `VALHALLA_API_KEY_HEADER`/`VALHALLA_API_KEY`. No NEXT_PUBLIC key. Function limits are per instance; enforce the aggregate budget at the proxy.

Follow the [deployment and rollback runbook](../production-valhalla-deployment-runbook.md). Monitor status plus a real route, check `check:production-routing -- --require-remote`, then separately approve a preview and production deployment. An HTTP 200 homepage or healthy local container does not clear this gate.
