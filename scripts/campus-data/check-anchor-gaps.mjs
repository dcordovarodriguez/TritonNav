// Read-only: correlate outdoor arrival points to the existing local pedestrian graph.
import data from "../../data/campus/index.js";
import {REPORT_DIR,writeJson} from "./common.mjs";
import path from "node:path";
const entrances=data.CAMPUS_ENTRANCES.filter(e=>e.coordinates);
const rows=[];
for(const e of entrances) {
  const p=e.routingAnchor || e.coordinates;
  const response=await fetch("http://127.0.0.1:8002/locate",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({locations:[{lat:p.lat,lon:p.lng}],costing:"pedestrian"}),signal:AbortSignal.timeout(8000)});
  if(!response.ok) throw new Error("Local /locate returned HTTP "+response.status);
  const [answer]=await response.json();
  const candidates=(answer?.edges || []).map(edge=>({wayId:edge.way_id,offsetMeters:Math.round(Math.hypot(
    (p.lat-edge.correlated_lat)*111320,(p.lng-edge.correlated_lon)*111320*Math.cos(p.lat*Math.PI/180)))}))
    .filter(c=>Number.isFinite(c.offsetMeters)).sort((a,b)=>a.offsetMeters-b.offsetMeters);
  rows.push({entrance:e.id,building:e.buildingId,closest:candidates[0]||null,
    review:!candidates.length?"disconnected":candidates[0].offsetMeters>15?"inspect gap":"inspect access on site"});
}
await writeJson(path.join(REPORT_DIR,"anchor-network.json"),{checkedAt:new Date().toISOString(),rows,
  changedEdges:[],method:"Nearest OSM pedestrian edge; correlation alone is not evidence of legal access or an entrance connection."});
console.log(JSON.stringify(rows.filter(r=>r.review!=="inspect access on site")));
console.log("Checked",rows.length,"outdoor points; no network or tile writes.");
