const EARTH_RADIUS_METERS = 6371000;
const WALKING_METERS_PER_MINUTE = 80.4672;

function validPoint(point) {
  return Number.isFinite(point?.lat) && Number.isFinite(point?.lng) &&
    Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
}

// This is a straight-line distance and speed-based estimate, not a walkable route.
export function calculateDirectLineEstimate(origin, destination) {
  if (!validPoint(origin) || !validPoint(destination)) return null;
  const radians = (value) => value * Math.PI / 180;
  const dLat = radians(destination.lat - origin.lat);
  const dLng = radians(destination.lng - origin.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(origin.lat)) *
    Math.cos(radians(destination.lat)) * Math.sin(dLng / 2) ** 2;
  const distanceMeters = Math.round(EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a))));
  if (!distanceMeters) return null;
  return {
    distanceMeters,
    durationMinutes: Math.max(1, Math.ceil(distanceMeters / WALKING_METERS_PER_MINUTE)),
    points: [origin, destination]
  };
}

export function canUseDirectLineFallback(code) {
  return ["PROVIDER_CONFIGURATION", "PROVIDER_FAILURE", "PROVIDER_TIMEOUT", "PROVIDER_RESPONSE", "ROUTE_REQUEST_FAILED"].includes(code);
}
