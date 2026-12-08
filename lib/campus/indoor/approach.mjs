// Local tangent plane is sufficient for campus-scale pedestrian polylines.
// On loops, choose the earlier segment on a tie to avoid premature arrival.
export function routeProgress(route, fix) {
  const path = route?.geometry?.coordinates;
  if (!fix || !Array.isArray(path) || path.length < 2 || !Number.isFinite(fix.accuracy) ||
      fix.accuracy < 0 || fix.accuracy > 30 || !Number.isFinite(fix.lat) || !Number.isFinite(fix.lng)) return null;
  const scale = 111320 * Math.cos(fix.lat * Math.PI / 180);
  const xy = ([lng, lat]) => [(lng - fix.lng) * scale, (lat - fix.lat) * 111320];
  let length = 0, nearest = Infinity, along = 0;
  for (let i = 1; i < path.length; i++) {
    const [x,y] = xy(path[i-1]), [u,v] = xy(path[i]);
    const dx = u-x, dy = v-y, d = Math.hypot(dx,dy);
    if (!d) continue;
    const t = Math.max(0,Math.min(1,-(x*dx+y*dy)/(d*d)));
    const deviation = Math.hypot(x+t*dx,y+t*dy);
    if (deviation < nearest) { nearest = deviation; along = length + t*d; }
    length += d;
  }
  if (!length || nearest > Math.max(15,fix.accuracy)) return null;
  const remaining = Math.max(0,1-along/length);
  return {seconds:remaining*route.durationSeconds, meters:remaining*route.distanceMeters};
}
export function approachState(seconds, manualState) {
  if (manualState === "reached" || manualState === "indoors") return manualState;
  if (!Number.isFinite(seconds)) return "outdoor";
  return seconds <= 30 ? "entrance" : seconds <= 120 ? "approaching" : "outdoor";
}

export function isVerifiedPublicDoor(entrance) {
  return entrance?.verified === true && entrance.publicAccess === true && !entrance.roomAccessUnverified;
}

export function nearVerifiedDoor(entrance, fix, progress) {
  const point = entrance?.coordinates;
  if (!isVerifiedPublicDoor(entrance) || !progress || progress.meters > 50 || !point ||
      ![point.lat,point.lng,fix?.lat,fix?.lng,fix?.accuracy].every(Number.isFinite) ||
      fix.accuracy < 0 || fix.accuracy > 10) return false;
  const meters = Math.hypot((point.lat-fix.lat)*111320,
    (point.lng-fix.lng)*111320*Math.cos(fix.lat*Math.PI/180));
  return meters + fix.accuracy <= 18;
}
