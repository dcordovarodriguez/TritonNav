import { validateLineStringGeometry } from "./routeModel.mjs";
// Bounded, short-lived and in browser memory only.
const recent = new Map();

export async function chooseEntrance({buildingId, roomId, entrances, origin, fallbackPoint, signal, request, options = {}}) {
  const eligible = entrances.filter(e => e.buildingId === buildingId && e.verified === true &&
    e.publicAccess === true && !e.roomAccessUnverified && !e.operatingHours &&
    (!roomId || !Array.isArray(e.connectedRoomIds) || e.connectedRoomIds.includes(roomId)) &&
    (!e.operationalStatus || ["active","operational","open"].includes(e.operationalStatus)) &&
    (!(options.avoidStairs || options.wheelchair) || (e.accessible === true && e.stairs === false)) &&
    [e.routingAnchor || e.coordinates].every(p => Number.isFinite(p?.lat) && Number.isFinite(p?.lng)));
  const routeTo = async destination => {
    const key = JSON.stringify([origin.lat,origin.lng,destination.lat,destination.lng,options]);
    const cached = recent.get(key);
    signal?.throwIfAborted();
    if (cached?.request === request && cached.until > Date.now()) return cached.route;
    const route = await request({origin, destination, options, signal});
    if (route?.provider !== "valhalla" || route.isEstimated !== false ||
        !(route.distanceMeters > 0 && route.durationSeconds > 0)) throw new Error("Invalid walking route response.");
    validateLineStringGeometry(route.geometry);
    if (recent.size >= 32) recent.delete(recent.keys().next().value);
    recent.set(key,{request,until:Date.now()+30000,route});
    return route;
  };
  if (!eligible.length) {
    if (entrances.some(e => e.verified) || options.avoidStairs || options.wheelchair || !fallbackPoint)
      throw Object.assign(new Error("No eligible verified entrance."), {code:"UNROUTABLE"});
    return {route: await routeTo(fallbackPoint), entrance:null, reason:null};
  }
  const results = [];
  // Two provider requests at a time. Only an unroutable door can be skipped.
  for (let i = 0; i < eligible.length; i += 2) {
    await Promise.all(eligible.slice(i,i+2).map(async entrance => {
      signal?.throwIfAborted();
      try {
        const route = await routeTo(entrance.routingAnchor || entrance.coordinates);
        results.push({entrance,route});
      } catch (e) { if (e.code !== "UNROUTABLE") throw e; }
    }));
  }
  if (!results.length) throw Object.assign(new Error("No reachable entrance."), {code:"UNROUTABLE"});
  // Compare like with like: never assign zero indoor time to an unknown connection.
  const cost = e => e.roomTravel?.[roomId];
  const complete = !!roomId && results.every(({entrance}) => {
    const c = cost(entrance);
    return c?.method && [c.walkSeconds,c.verticalSeconds,c.accessPenaltySeconds].every(v => Number.isFinite(v) && v >= 0);
  });
  const total = ({route,entrance}) => route.durationSeconds + (complete ?
    cost(entrance).walkSeconds + cost(entrance).verticalSeconds + cost(entrance).accessPenaltySeconds : 0);
  results.sort((a,b) => total(a)-total(b) || a.entrance.id.localeCompare(b.entrance.id));
  return {...results[0],reason:complete ? "Shortest modeled total travel time." : "Shortest outdoor walk among reachable public entrances; indoor time is unknown."};
}
