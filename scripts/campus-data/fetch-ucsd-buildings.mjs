import path from "node:path";
import { GIS_ROOT, RAW_DIR, ensureDir, fetchJson, stamp, writeJson } from "./common.mjs";

const timestamp = new Date().toISOString();
// Page by object ID, not by an offset into a potentially changing join.
async function campusFeatures(layerId) {
  const url = `${GIS_ROOT}/${layerId}/query`;
  const envelope = new URLSearchParams({
    f: "json", where: "1=1", returnIdsOnly: "true",
    geometry: "-117.255,32.858,-117.215,32.8955", inSR: "4326",
    geometryType: "esriGeometryEnvelope", spatialRel: "esriSpatialRelIntersects"
  });
  const {objectIds, objectIdFieldName} = await fetchJson(`${url}?${envelope}`);
  if (!Array.isArray(objectIds) || !objectIds.length || !objectIdFieldName) throw new Error("Missing campus GIS IDs");
  const ids = [...new Set(objectIds)].sort((a,b) => a-b);
  const features = [];
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    const params = new URLSearchParams({objectIds: batch.join(","), outFields: "*", returnGeometry: "true", outSR: "4326", f: "geojson"});
    const page = await fetchJson(`${url}?${params}`);
    const returned = new Set(page.features?.map(f => Number(f.id ?? f.properties[objectIdFieldName])));
    if (returned.size !== batch.length || batch.some(id => !returned.has(id))) throw new Error("Incomplete campus GIS page; retry snapshot");
    const checkPositions = value => {
      if (!Array.isArray(value) || !value.length) throw new Error("Missing campus GIS geometry");
      if (Array.isArray(value[0])) return value.forEach(checkPositions);
      const [lng,lat]=value;
      if (!(Number.isFinite(lng) && Number.isFinite(lat) && lng > -117.3 && lng < -117.18 && lat > 32.8 && lat < 33))
        throw new Error("Unexpected campus GIS coordinate order or projection");
    };
    for (const feature of page.features) checkPositions(feature.geometry?.coordinates);
    features.push(...page.features);
  }
  return {type:"FeatureCollection", features};
}
const metadata = await fetchJson(`${GIS_ROOT}?f=pjson`);
const points = await campusFeatures(0);
const footprints = await campusFeatures(2);
if (!Array.isArray(points.features) || !Array.isArray(footprints.features)) throw new Error("Expected GeoJSON feature collections from UCSD GIS.");
await ensureDir(RAW_DIR);
const file = path.join(RAW_DIR, `ucsd-buildings-${stamp()}.json`);
await writeJson(file, { sourceUrl: GIS_ROOT, retrievedAt: timestamp, metadata, points, footprints });
console.log(`Saved ${points.features.length} building points and ${footprints.features.length} footprints to ${path.relative(process.cwd(), file)}`);
