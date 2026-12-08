import fs from "node:fs/promises";
import path from "node:path";
import data from "../../data/campus/index.js";
import resolver from "../../lib/campus/resolver.js";
import catalog from "../../lib/campus/collegeInventory.js";
import {GENERATED_DIR, REPORT_DIR, latestFile, normalizeName, writeJson} from "./common.mjs";

const {CAMPUS_BUILDINGS: buildings, CAMPUS_ROOMS: rooms, CAMPUS_ENTRANCES: entrances, CAMPUS_COLLEGES: colleges, CAMPUS_PLACES: places, CAMPUS_UTILITIES: utilities} = data;
const checked = e => e.publicAccess === true && e.verified === true && !e.roomAccessUnverified;
const sourcedRoom = r => r.source?.sourceType === "classroom-attributes";
const collegeRows = colleges.map(c => {
  const {buildings: members,residential,missingResidential} = catalog.collegeInventory(c);
  const ids = new Set(members.map(b => b.id));
  const linkedRooms = rooms.filter(r => ids.has(r.buildingId));
  return {college:c.name, cataloged:members.length, confirmedActive:members.filter(b => ["active","operational"].includes(b.operationalStatus)).length,
    residentialBuildings:members.filter(b => ["housing","residence hall","apartment building"].includes(b.type)).length,
    documentedHousingGroups:residential.length, unmatchedHousingGroups:missingResidential.length,
    academicTagged:members.filter(b => b.type === "academic").length, administrativeTagged:members.filter(b => b.type === "administrative").length,
    diningTagged:members.filter(b => b.type === "dining").length, sourcedRooms:linkedRooms.filter(sourcedRoom).length,
    publicDoors:entrances.filter(e => ids.has(e.buildingId) && checked(e)).length,
    routableBuildings:members.filter(b => !b.replacementId && resolver.resolveCampusDestination(b.id)?.routingCoordinate).length,
    buildingsNeedingDoorCheck:members.filter(b => !entrances.some(e => e.buildingId === b.id && checked(e))).length,
    memberIds:[...ids]};
});
const reviewed = await latestFile("ucsd-buildings-",GENERATED_DIR,".normalized.json");
const official = JSON.parse(await fs.readFile(reviewed,"utf8")).buildings;
const key = s => normalizeName(s || "");
const rows = official.map(b => {
  const ids = buildings.filter(local => b.facilityId && local.facilityId === b.facilityId);
  const names = new Set([b.name,b.shortName,...b.aliases].map(key).filter(Boolean));
  const matches = ids.length ? ids : buildings.filter(local => [local.name,local.officialName,local.code,...local.aliases||[]].some(n => names.has(key(n))));
  const local = matches.length === 1 ? matches[0] : null;
  return {facilityId:b.facilityId, name:b.name, lifecycle:b.lifecycleStage, facilityStatus:b.facilityStatus,
    review:matches.length > 1 ? "ambiguous" : local ? "matched-review" : "new-candidate", candidateIds:matches.map(m=>m.id),
    identity:ids.length ? "facility ID" : "name or alias", nameDiffers:local ? key(b.name)!==key(local.name) : null,
    statusDiffers:local?.operationalStatus ? b.operationalStatus!==local.operationalStatus : null,
    positionDiffers:local?.centroid ? Math.abs(local.centroid.lat-b.latitude)>0.00005 || Math.abs(local.centroid.lng-b.longitude)>0.00005 : null};
});
const snapshots = (await fs.readdir(GENERATED_DIR)).filter(n=>n.startsWith("ucsd-buildings-") && n.endsWith(".normalized.json")).sort();
const prior = snapshots.length>1 ? JSON.parse(await fs.readFile(path.join(GENERATED_DIR,snapshots.at(-2)),"utf8")).buildings : null;
const changes = [];
if (prior) {
  const byId = list => {
    const map=new Map();
    for(const b of list) if(b.facilityId) map.set(b.facilityId,map.has(b.facilityId)?null:b);
    return map;
  };
  const a=byId(prior), b=byId(official);
  for(const id of new Set([...a.keys(),...b.keys()])) {
    const old=a.get(id), next=b.get(id);
    if(old === null || next === null) {changes.push({id,review:"ambiguous facility ID"}); continue;}
    if(!old || !next) {changes.push({id,review:old?"missing; do not retire automatically":"new"}); continue;}
    const fields=["name","shortName","aliases","address","latitude","longitude","lifecycleStage","facilityStatus"];
    const diff=fields.filter(k=>JSON.stringify(old[k])!==JSON.stringify(next[k]));
    if(diff.length) changes.push({id,fields:diff,previousName:old.name,currentName:next.name});
  }
}
const read = async prefix => JSON.parse(await fs.readFile(await latestFile(prefix,GENERATED_DIR),"utf8"));
const roomData = await read("ucsd-classrooms-"), {links} = await read("campus-room-building-links-");
const stagedRooms = roomData.rooms.map((r,i) => {
  if (r.registrarCode !== links[i]?.registrarCode) throw new Error("Mismatched room/link snapshots. Run reconciliation first.");
  const {buildingId} = links[i];
  const matches = rooms.filter(x => buildingId && x.buildingId===buildingId && (key(x.number)===key(r.room) || key(x.registrarCode || x.name)===key(r.registrarCode)));
  const local = matches.length===1 ? matches[0] : null;
  return {buildingId, candidateId:buildingId && (local?.id || buildingId+"-"+key(r.room).replaceAll(" ","-")), room:r.room, registrar:r.registrarCode,
    officialFloorLabel:r.floor, numericFloor:/^-?\d+$/.test(r.floor || "") ? Number(r.floor) : null, roomType:r.roomType, capacity:r.capacity, source:r.sourceUrl,
    sourceCheckedAt:r.sourceCheckedAt, wing:null, indoorConnections:[], accessStatus:"unknown", conflicts:matches.length>1?matches.map(m=>m.id):[],
    currentId:local?.id || null, currentFloor:local?.floorLabel ?? local?.floor ?? null, floorConflict:local?.floor != null && r.floor != null && String(local.floorLabel ?? local.floor)!==String(r.floor),
    review:matches.length>1?"ambiguous-room":!buildingId ? "parent-unresolved" : !r.used || !r.registrarControlled ? "public-use-review" : local ? "compare" : "candidate", indoorCoordinates:null};
});
const subset = name => rows.filter(b=>b.review===name).length;
const summary = {catalogBuildings:buildings.length, rooms:rooms.length, sourcedRooms:rooms.filter(sourcedRoom).length,
  sourcedFloors:rooms.filter(r=>sourcedRoom(r)&&r.floor!=null).length, entrances:entrances.length, verifiedPublicDoors:entrances.filter(checked).length,
  restaurants:places.filter(p=>p.type==="restaurant").length, services:places.filter(p=>p.type==="campus service").length,
  stagedBuildings:rows.length, stageMatched:subset("matched-review"), stageAmbiguous:subset("ambiguous"), stageUnmatched:subset("new-candidate")};
await writeJson(path.join(REPORT_DIR,"inventory.json"), {summary,colleges:collegeRows, buildings:buildings.map(b=>({...b, operationalStatus:b.operationalStatus || "unverified"})),
  entrances, currentRooms:rooms, services:places.filter(p=>p.directoryEntry), foodUtilities:utilities.filter(u=>u.categoryId==="food"),
  stagedBuildings:rows, stagedRooms, snapshotChanges:prior?changes:null, unverifiedRoomFloors:rooms.filter(r=>!sourcedRoom(r)||r.floor==null).map(r=>r.id),
  missingLocalFacilityIds:buildings.filter(b=>b.facilityId && !rows.some(r=>r.facilityId===b.facilityId)).map(b=>b.id)});
console.log(JSON.stringify(summary)); console.table(collegeRows.map(({memberIds,...counts})=>counts));
