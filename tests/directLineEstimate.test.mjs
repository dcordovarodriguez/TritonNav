import test from "node:test";
import assert from "node:assert/strict";
import { calculateDirectLineEstimate, canUseDirectLineFallback } from "../lib/routing/directLineEstimate.mjs";
import resolver from "../lib/campus/resolver.js";

test("Coalition classrooms use UCSD's published Glass Center door as an outdoor arrival point", () => {
  const destination = resolver.resolveCampusDestination("COA 117");
  assert.equal(destination.room?.name, "COA 117");
  assert.equal(destination.entrance?.id, "coalition-glass-center-front-door");
  assert.equal(destination.entrance?.accessible, null);
  assert.equal(destination.entrance?.roomAccessUnverified, true);
  assert.deepEqual(destination.routingCoordinate, { lat: 32.882, lng: -117.24069444444444 });
  assert.match(resolver.createRoomDirections("coalition", "117"), /Access from this door to room 117 has not been verified/);
  assert.equal(resolver.createRoomDirections("coalition", ""), null);
});

test("a direct-line estimate uses only its two endpoints and reports approximate distance and time", () => {
  const origin = { lat: 32.87788, lng: -117.23604 };
  const destination = { lat: 32.882, lng: -117.24069444444444 };
  const result = calculateDirectLineEstimate(origin, destination);
  assert.deepEqual(result.points, [origin, destination]);
  assert.ok(result.distanceMeters > 500 && result.distanceMeters < 800);
  assert.ok(result.durationMinutes >= 6 && result.durationMinutes <= 10);
  assert.equal(calculateDirectLineEstimate(origin, origin), null);
  assert.equal(calculateDirectLineEstimate({ lat: NaN, lng: 0 }, destination), null);
});

test("a provider outage permits an estimate, but an unroutable result is not hidden", () => {
  assert.equal(canUseDirectLineFallback("PROVIDER_CONFIGURATION"), true);
  assert.equal(canUseDirectLineFallback("PROVIDER_TIMEOUT"), true);
  assert.equal(canUseDirectLineFallback("UNROUTABLE"), false);
  assert.equal(canUseDirectLineFallback("INVALID_REQUEST"), false);
});
