"use client";
import {useEffect, useState} from "react";
import {approachState, isVerifiedPublicDoor, nearVerifiedDoor, routeProgress} from "@/lib/campus/indoor/approach.mjs";

export default function EntranceHandoff({route, room, entrance, deviceOrigin, onApproach}) {
  const [manual, setManual] = useState(null);
  const [progress, setProgress] = useState(null);
  const [poorFix, setPoorFix] = useState(false);
  useEffect(() => {
    if (!deviceOrigin || manual || !navigator.geolocation) return;
    let active = true;
    let expiry;
    const watch = navigator.geolocation.watchPosition(({coords, timestamp}) => {
      if (!active) return;
      const age = Date.now()-timestamp;
      const fix = {lat:coords.latitude, lng:coords.longitude, accuracy:coords.accuracy};
      const next = age >= 0 && age < 20000 ? routeProgress(route, fix) : null;
      setProgress(next && {...next, nearDoor:nearVerifiedDoor(entrance, fix, next)});
      setPoorFix(!next);
      clearTimeout(expiry);
      if (next) expiry = setTimeout(() => {if (active) {setProgress(null); setPoorFix(true);}}, 20000-age);
    }, () => { if (active) {setProgress(null); setPoorFix(true);} },
    {enableHighAccuracy:true, maximumAge:5000, timeout:15000});
    return () => {active = false; clearTimeout(expiry); navigator.geolocation.clearWatch(watch);};
  }, [route, deviceOrigin, entrance, manual]);
  const state = approachState(progress?.nearDoor ? 0 : progress?.seconds,manual);
  useEffect(() => {
    if (state === "approaching" || state === "entrance") onApproach("expanded");
  }, [state, onApproach]);
  const verifiedFloor = room?.source?.sourceType === "classroom-attributes" ? room.floorLabel : null;
  return <section className="destination-intelligence-section" aria-label="Building arrival">
    <strong>{{outdoor:"Building arrival",approaching:"Approaching the building",entrance:"Near the route endpoint",indoors:"Inside the building",reached:"Destination reached"}[state]}</strong>
    {progress && !manual && <p>About {Math.ceil(progress.seconds/60)} min · {Math.round(progress.meters)} m remaining outdoors</p>}
    {poorFix && !manual && <p>Location is too uncertain to track this approach. Confirm when you enter.</p>}
    {state !== "outdoor" && state !== "reached" && <ol>
      {!manual && <li>{isVerifiedPublicDoor(entrance) ? `Look for ${entrance.name}.` : "Confirm the public entrance using posted signs."}</li>}
      {verifiedFloor != null && <li>Follow signs for level {verifiedFloor}.</li>}
      {room && <li>Check the building directory for room {room.number}.</li>}
      <li>Detailed corridor directions are not verified.</li>
    </ol>}
    {state !== "reached" && <button className="sheet-text-button" type="button"
      onClick={() => setManual(manual ? "reached" : "indoors")}>{manual ? "I've reached my destination" : "I've entered the building"}</button>}
  </section>;
}
