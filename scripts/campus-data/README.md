# UCSD campus data audit

This workflow reads public UC San Diego sources, stores timestamped snapshots under ignored `data/campus/imports/raw/`, and writes normalized data and review reports under ignored `data/campus/imports/generated/ucsd/`. It never writes the app catalog or creates a PR.

```sh
npm run campus-data:audit
```

The building pipeline reads the public [Buildings Campus Map ArcGIS service](https://admin-enterprise-gis.ucsd.edu/server/rest/services/Buildings/Buildings_Campus_Map/MapServer), including point and footprint layers. It preserves lifecycle metadata; GIS `Construction` remains a construction candidate even when another newer UCSD source says a building is open.

The classroom and media pipeline reads the public [Facilities classroom export](https://facilities.ucsd.edu/NA/ClassroomAttributes/Default.htm?view=ClassroomAttributes). The export is SpreadsheetML served as an `.xls` download. Classroom rows are joined to media rows by Registrar Code. Empty fields stay empty; unknown room coordinates and internal paths are not inferred.

The comparison uses a broad campus-core envelope to keep UCSD-wide facilities outside the primary candidate list. This envelope is a discovery aid only. An unmatched GIS record is not automatically a TritonNav destination. Room links are made only when an official building name or alias exactly matches a current canonical record; unresolved room links are reported.

Reports include building candidates, room differences, unresolved parent links and a Ridge Walk North inventory. Review lifecycle conflicts, aliases, floors, and anchors before publishing.

The Tuesday GitHub Action (17:00 UTC) is gated by `UCSD_DATA_AUDIT_AUTHORIZED`. If explicitly authorized, it uploads aggregate counts only and updates a review issue; it does not publish campus data.

## Local review (December 2026)

Run `npm run campus-data:audit`, then `npm run campus-data:directories` and `npm run campus-data:inventory`.
The detailed current reports are now in ignored `data/campus/imports/generated/ucsd/review/`, not the historical tracked `reports/` snapshots.
No download changes the runtime catalog. Do not enable the scheduled job or publish raw records without source-owner approval.
See [the expansion report](../../docs/campus-expansion/README.md).
