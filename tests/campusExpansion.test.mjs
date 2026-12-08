import assert from "node:assert/strict";
import test from "node:test";
import {searchCampusIndex} from "../lib/searchIndex.js";
import resolver from "../lib/campus/resolver.js";
import {chooseEntrance} from "../lib/routing/chooseEntrance.mjs";
import {createProviderBudget} from "../lib/routing/providerBudget.mjs";
import {approachState,nearVerifiedDoor,routeProgress} from "../lib/campus/indoor/approach.mjs";
import {requestWalkingRoute} from "../services/routingService.mjs";

test("explicit rooms never silently substitute another room, including compact codes", () => {
  for (const q of ["Center Hall 315","CENTR315","Center Hall room 315","FAH 9999"]) assert.deepEqual(searchCampusIndex(q),[]);
  for (const q of ["FAH1100","Franklin Antonio Hall room 1100","FAH 1100"]) assert.equal(searchCampusIndex(q)[0].key,"fah-1100");
  assert.equal(searchCampusIndex("COA 117")[0].key,"coalition-117");
  assert.equal(resolver.resolveCampusDestination("center-hall","315"),null);
});
test("directory children retain identity and cannot route to the old clinic or an unopened venue", () => {
  for (const q of ["student-health-services","student-health-optometry","student-health-pharmacy"]) {
    const d=resolver.resolveCampusDestination(q);
    assert.equal(d.place.id,q); assert.equal(d.building.id,"triton-health-wellness"); assert.equal(d.routingCoordinate,null);
  }
  assert.equal(resolver.resolveCampusDestination("Strauss Family Gallery").routingCoordinate,null);
  assert.equal(resolver.resolveCampusDestination("Panda Express").building.id,"price-center");
});
test("college markers and multi-building communities don't represent walking origins", () => {
  for (const c of resolver.getAllCampusColleges()) assert.equal(resolver.resolveCampusDestination(c.id).routingCoordinate,null);
  const h=searchCampusIndex("Pepper Canyon East and Matthews Apartments").find(x=>x.groupId);
  assert.ok(h?.groupId); assert.equal(h.coordinates,null);
});
const origin={lat:32.88,lng:-117.24};
const entrance=(id,lng,extra={})=>({id,buildingId:"fixture",verified:true,publicAccess:true,coordinates:{...origin,lng},...extra});
const east=entrance("east",-117.239),west=entrance("west",-117.241);
const request=async({origin:o,destination:d})=>({geometry:{type:"LineString",coordinates:[[o.lng,o.lat],[d.lng,d.lat]]},
  provider:"valhalla",isEstimated:false,distanceMeters:200,durationSeconds:Math.abs(o.lng-d.lng)*50000+1});
const base={buildingId:"fixture",origin,entrances:[east,west],request};
test("opposite approaches select different doors without assuming indoor costs",async()=>{
  for (const [lng,expected] of [[-117.238,"east"],[-117.242,"west"]]) {
    const result=await chooseEntrance({...base,origin:{...origin,lng}});
    assert.equal(result.entrance.id,expected); assert.match(result.reason,/indoor time is unknown/);
  }
});
test("indoor comparison includes vertical cost and only compares documented costs",async()=>{
  const withCost=(e,verticalSeconds)=>({...e,roomTravel:{r:{method:"fixture",walkSeconds:5,verticalSeconds,accessPenaltySeconds:0}}});
  const result=await chooseEntrance({...base,roomId:"r",entrances:[withCost(east,100),withCost(west,1)]});
  assert.equal(result.entrance.id,"west"); assert.match(result.reason,/total/);
});
test("closed, restricted, uncertain hours, incompatible rooms and unverified step-free paths fail closed",async()=>{
  for(const props of [{operationalStatus:"closed"},{publicAccess:false},{operatingHours:"9-5"},{connectedRoomIds:["other"]}]) {
    await assert.rejects(chooseEntrance({...base,roomId:"r",fallbackPoint:west.coordinates,entrances:[{...east,...props}]}),{code:"UNROUTABLE"});
  }
  await assert.rejects(chooseEntrance({...base,options:{avoidStairs:true}}),{code:"UNROUTABLE"});
});
test("indoor preview thresholds, manual arrival and low-accuracy/off-route GPS",()=>{
  const route={geometry:{coordinates:[[-117.24,32.88],[-117.24,32.89]]},distanceMeters:1000,durationSeconds:200};
  assert.equal(approachState(121),"outdoor"); assert.equal(approachState(120),"approaching");
  assert.equal(approachState(30),"entrance"); assert.equal(approachState(0),"entrance");
  assert.equal(approachState(null,"indoors"),"indoors"); assert.equal(approachState(150,"reached"),"reached");
  assert.equal(routeProgress(route,{...origin,accuracy:65}),null); assert.equal(routeProgress(route,{...origin,lng:-117.25,accuracy:5}),null);
  assert.ok(Math.abs(routeProgress(route,{...origin,lat:32.885,accuracy:5}).seconds-100)<1);
  const atDoor={...east.coordinates,accuracy:6};
  assert.ok(nearVerifiedDoor(east,atDoor,{meters:9}));
  assert.equal(nearVerifiedDoor({...east,roomAccessUnverified:true},atDoor,{meters:9}),false);
  assert.equal(nearVerifiedDoor(east,{...atDoor,accuracy:65},{meters:9}),false);
  assert.equal(nearVerifiedDoor(east,atDoor,{meters:800}),false);
});
test("provider budget enforces concurrent and per-window limits",()=>{
  let t=0; const take=createProviderBudget({maxConcurrent:1,maxCalls:2,windowMs:15,now:()=>t});
  const first=take(); assert.equal(take(),null); first(); take()(); assert.equal(take(),null); t=16; assert.equal(typeof take(),"function");
});
test("a cancelled preview does not cancel its replacement",async t=>{
  let calls=0; const first=new AbortController(), second=new AbortController();
  t.mock.method(globalThis,"fetch",async (_url,{signal})=>{
    calls++;
    if(calls===1) return new Promise((_res,rej)=>signal.addEventListener("abort",()=>rej(signal.reason),{once:true}));
    return Response.json(await request({origin,destination:east.coordinates}));
  });
  const a=requestWalkingRoute({origin,destination:east.coordinates,signal:first.signal});
  const b=requestWalkingRoute({origin,destination:west.coordinates,signal:second.signal});
  first.abort(); await assert.rejects(a); assert.equal((await b).provider,"valhalla"); assert.equal(calls,2);
});
