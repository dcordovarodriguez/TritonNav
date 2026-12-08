import resolver from "../../lib/campus/resolver.js";
import {validateLineStringGeometry} from "../../lib/routing/routeModel.mjs";
const root = new URL(process.argv[2] || "http://127.0.0.1:3000");
if (!["localhost","127.0.0.1"].includes(root.hostname)) throw new Error("Local acceptance test only");
const cases = [
  ["Center Hall","FAH 1100"],["Sixth College","Center Hall 315"],["Geisel Library","Price Center"],
  ["Mandeville Center","APM"],["John Muir College","Triton Health and Wellness Building"],
  ["Sixth College","Student Health Optometry"],["Seventh College","Triton Alumni and Welcome Center"],
  ["Eighth College","Franklin Antonio Hall"],["Price Center","Panda Express"]
];
for (const [from,to] of cases) {
  const a=resolver.resolveCampusDestination(from),b=resolver.resolveCampusDestination(to);
  const ap=a?.routingCoordinate,bp=b?.routingCoordinate;
  const result={from,to,building:b?.building?.id||null,room:b?.room?.id||null,entrance:b?.entrance?.id||null,
    provider:null,meters:null,seconds:null,points:0,indoor:"not initiated"};
  if(!ap || !bp) Object.assign(result,{status:"BLOCKED",reason:[a?.kind==="college" && "choose a specific origin",!b && "room not verified",b && !bp && "no eligible endpoint"].filter(Boolean).join("; ")});
  else if(ap.lat===bp.lat && ap.lng===bp.lng) Object.assign(result,{status:"PASS",reason:"same parent arrival point; no separate outdoor route"});
  else {
    const point=p=>({latitude:p.lat,longitude:p.lng});
    const response=await fetch(new URL("/api/routes/walking",root),{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({origin:point(ap),destination:point(bp)}),signal:AbortSignal.timeout(15000)});
    const route=await response.json();
    let valid=false;
    try {validateLineStringGeometry(route.geometry); valid=route.provider==="valhalla" && route.isEstimated===false && route.distanceMeters>0 && route.durationSeconds>0;} catch {}
    Object.assign(result,{status:response.ok&&valid?"PASS":"FAIL",http:response.status,provider:route.provider,estimated:route.isEstimated,
      meters:route.distanceMeters,seconds:route.durationSeconds,points:route.geometry?.coordinates.length||0,error:route.error?.code});
    if(result.status==="FAIL") process.exitCode=1;
  }
  console.log(JSON.stringify(result));
}
