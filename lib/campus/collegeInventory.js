const { CAMPUS_BUILDINGS, CAMPUS_COLLEGES, UNDERGRADUATE_COLLEGE_HOUSING } = require("../../data/campus/index.js");

// Local associations, not a territorial boundary or administrative ownership.
function collegeInventory(college) {
  const housing = UNDERGRADUATE_COLLEGE_HOUSING.find(h => h.collegeId === college.id);
  const residential = housing?.documentedResidentialBuildings || [];
  const ids = new Set([...college.associatedBuildingIds, ...residential.map(b => b.buildingId)]);
  const district = college.id.replace(/-college.*$/, "");
  const buildings = CAMPUS_BUILDINGS.filter(b => b.type !== "college" &&
    (ids.has(b.id) || b.college === college.name || b.district === district));
  return { buildings, residential, missingResidential: residential.filter(b => !buildings.some(x => x.id === b.buildingId)) };
}

function collegeForDestination(id) {
  return CAMPUS_COLLEGES.find(c => c.id === id || c.associatedBuildingIds.includes(id) &&
    CAMPUS_BUILDINGS.some(b => b.id === id && b.type === "college"));
}
module.exports = { collegeInventory, collegeForDestination };
