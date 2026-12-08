// Editorial directory entries. Bulk GIS geometry is staged separately pending reuse clearance.
const overview = "https://today.ucsd.edu/story/triton-center-a-new-gateway-for-campus-and-community";
const health = "https://studenthealth.ucsd.edu/appointments/hours-location.html";
const dining = "https://universitycenters.ucsd.edu/visit/directory.html";
const source = url => ({ authority: "UC San Diego", sourceType: "public-directory", url, retrievedAt: "2026-12-08" });
const buildings = [
  ["triton-health-wellness", "Triton Health and Wellness Building", "active", health],
  ["triton-administrative-services", "Triton Administrative Services Building", "active", overview],
  ["triton-alumni-welcome", "Triton Alumni and Welcome Center", "active", "https://today.ucsd.edu/slideshows/homecoming-2026"],
  ["triton-forum", "The Forum", "unverified", overview]
].map(([id, name, operationalStatus, url]) => ({
  id, name, aliases: [], type: "building", centroid: null, source: source(url),
  address: id === "triton-health-wellness" ? "9520 Gilman Drive" : null,
  operationalStatus, routingStatus: "entrance-unverified", district: "university-center"
}));
const places = [
  ["student-health-services", "Student Health Services", "triton-health-wellness", health, ["student health", "SHS", "student health center", "Student Health and Wellness Center"]],
  ["student-health-optometry", "Student Health Optometry", "triton-health-wellness", "https://studenthealth.ucsd.edu/services/optometry/index.html", ["optometry"]],
  ["student-health-pharmacy", "Student Health Pharmacy", "triton-health-wellness", overview, ["SHS pharmacy"]],
  ["student-physical-therapy", "Student Physical Therapy", "triton-health-wellness", overview, ["physical therapy"]],
  ["teaching-learning-commons", "Teaching and Learning Commons", "triton-administrative-services", overview],
  ["triton-transfer-hub", "Triton Transfer Hub", "triton-administrative-services", overview],
  ["global-initiatives", "Global Initiatives", "triton-administrative-services", overview],
  ["student-first-stop", "Student First Stop", "triton-administrative-services", overview],
  ["jacobs-celebration-hall", "Joan and Irwin Jacobs Celebration Hall", "triton-forum", overview, ["Celebration Hall"], "unverified"],
  ["strauss-family-gallery", "Strauss Family Gallery", "triton-forum", overview, [], "upcoming"],
  ["pc-panda-express", "Panda Express", "price-center", dining],
  ["pc-curry-up-now", "Curry Up Now", "price-center", dining],
  ["pc-santorini", "Santorini Greek Island Grill", "price-center", dining]
].map(([id, name, relatedBuildingId, url, aliases = [], operationalStatus = "active"]) => ({
  id, name, relatedBuildingId, aliases, operationalStatus, directoryEntry: true, coordinates: null,
  type: url === dining ? "restaurant" : "campus service", source: source(url)
}));
module.exports = { buildings, places };
