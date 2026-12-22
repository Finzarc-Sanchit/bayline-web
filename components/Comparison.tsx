"use client";
import { modelURL, type ModelSource } from "../studio/model";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import type { Vehicle } from "../studio/vehicles";
import { sample, type Sprint } from "../studio/sprint";
import { SceneViewport } from "./Runtime";

// GSAP owns the live clock.
function resetClock(clock:Sprint){clock.elapsed=0;}

const colors=["#16afcb","#ec3020","#fff9eb"];

export function Comparison({vehicles,model}:{vehicles:Vehicle[];model?:ModelSource}) {
  const [excluded,setExcluded]=useState("");
  const [reduced,setReduced]=useState(true);
  const [phase,setPhase]=useState("Ready");
  const [elapsed,setElapsed]=useState(0);
  const root=useRef<HTMLElement>(null);
  const timeline=useRef<gsap.core.Timeline|null>(null);
  const sprint=useMemo<Sprint>(()=>({
    elapsed:0,
    lanes:vehicles.flatMap((v,i)=>v.id===excluded?[]:[{
      time:v.specifications.zeroTo100KmhSeconds,color:colors[i],
    }]),
  }),[vehicles,excluded]);
  const load=useCallback(async(signal:AbortSignal)=>{
    const {prepareTrack}=await import("../studio/track");
    return prepareTrack(modelURL(model!),sprint,signal);
  },[model,sprint]);
  useEffect(()=>{
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    function sync(){
      timeline.current?.kill();
      setReduced(media.matches);
      setPhase("Ready");
      setElapsed(0);
      resetClock(sprint);
    }
    sync();
    media.addEventListener("change",sync);
    return ()=>{media.removeEventListener("change",sync);timeline.current?.kill();};
  },[sprint]);
  const times=sprint.lanes.map(l=>l.time);
  const best=Math.min(...times);
  const tie=times.filter(t=>t===best).length>1;
  const results=reduced || phase==="Results";
  const running=!results && phase!=="Ready";

  function start(){
    if(running){timeline.current?.progress(1);return;}
    resetClock(sprint);
    setElapsed(0);
    setPhase("3");
    const sequence=gsap.timeline();
    timeline.current=sequence;
    // React owns the phase changes. Only the changing readouts follow GSAP ticks.
    const timer=root.current!.querySelector<HTMLElement>(".race-time")!;
    timer.textContent="0.00 s";
    const markers=root.current!.querySelectorAll<HTMLElement>(".race-plan i");
    const distance=sample(Math.max(...times),best).metres;
    const readouts=[...root.current!.querySelectorAll<HTMLElement>(".specification[data-active=true]")].map((el,i)=>({
      el,speed:el.querySelector<HTMLElement>(".race-value span"),
      bar:el.querySelector<HTMLElement>(".race-line div")!,
      marker:markers[i],time:times[i],
    }));
    function update(){
      timer.textContent=sprint.elapsed.toFixed(2)+" s";
      for(const lane of readouts){
        // On replay the result labels become speed readouts after the countdown mounts.
        const {speed,metres}=sample(sprint.elapsed,lane.time);
        lane.speed??=lane.el.querySelector<HTMLElement>(".race-value span");
        const value=String(speed);
        if(lane.speed && lane.speed.textContent!==value)lane.speed.textContent=value;
        lane.bar.style.transform="scaleX("+speed/100+")";
        lane.marker.style.right=4+84*metres/distance+"%";
      }
    }
    sequence.call(()=>setPhase("2"),[],1)
      .call(()=>setPhase("1"),[],2)
      .call(()=>setPhase("Running"),[],3)
      .to(sprint,{elapsed:Math.max(...times),duration:Math.max(...times),ease:"none",
        onUpdate:update,
        onComplete:()=>{setElapsed(sprint.elapsed);setPhase("Results");},
      },3);
  }

  return <section ref={root} id="performance" data-pane="performance" className="light" tabIndex={-1} aria-labelledby="performance-title">
    <div className="wrap">
      <div className="race-head row">
        <div className="heading">
          <p className="label"><span>03</span>Performance</p>
          <h2 id="performance-title">0–100 km/h</h2>
        </div>
        <div role="status" className="label">{results?"Results":phase}</div>
        {!reduced && <>
          <div className="race-time" role="timer" aria-label="Elapsed time">{elapsed.toFixed(2)+" s"}</div>
          <button className="button" onClick={start}>{running?"Skip to results":results?"Replay":"Start comparison"}</button>
        </>}
      </div>
      {!reduced && <div className="race-track" aria-hidden="true">
        {model?<SceneViewport id="track" load={load}><Diagram sprint={sprint} elapsed={elapsed}/></SceneViewport>
          :<Diagram sprint={sprint} elapsed={elapsed}/>}
        {running && phase!=="Running" && <strong>{phase}</strong>}
      </div>}
      <p className="race-note">{reduced?"Manufacturer figures":"Illustrative simulation · Speeds interpolated from manufacturer times. No road test."}
        {!reduced && model && " Concept cars mark the lanes."}</p>
      <div className="race-grid">
        {vehicles.map(({id,manufacturer,model:name,specifications:spec},i)=>{
          const {power,topSpeedKmh:top,zeroTo100KmhSeconds:time}=spec;
          const active=id!==excluded;
          const speed=sample(elapsed,time).speed;
          return <div key={id} className="specification" data-active={active}>
            <label><input type="checkbox" checked={active} disabled={running || (!!excluded && active)}
              aria-label={"Include "+manufacturer} onChange={()=>setExcluded(active?id:"")}/>
              <i style={{background:colors[i]}}/>{manufacturer}</label>
            <a href={spec.source} aria-label={manufacturer+" "+name+" specifications"}>{name} ↗</a>
            <div className="race-value">{!active?"Excluded":results?
              (time===best?(tie?"Joint fastest":"Fastest"):"+"+(time-best).toFixed(2)+" s"):
              <><span>{speed}</span> <small>km/h</small></>}</div>
            <div className="race-line"><div style={{background:colors[i],transform:"scaleX("+(active?(results?best/time:speed/100):0)+")"}}/></div>
            <dl>
              <div className="row"><dt>0–100 km/h</dt><dd>{time} s</dd></div>
              <div className="row"><dt>Power · {power.scope}</dt><dd>{power.value} {power.unit}</dd></div>
              <div className="row"><dt>Top speed</dt><dd>{top?(top.qualifier===">"?"> ":"")+top.value+" km/h":"—"}</dd></div>
            </dl>
          </div>;
        })}
      </div>
    </div>
  </section>;
}

function Diagram({sprint,elapsed}:{sprint:Sprint;elapsed:number}) {
  const distance=sample(Math.max(...sprint.lanes.map(l=>l.time)),Math.min(...sprint.lanes.map(l=>l.time))).metres;
  return <div className="race-plan">{sprint.lanes.map(l=><div key={l.color}>
    <i style={{color:l.color,right:4+84*sample(elapsed,l.time).metres/distance+"%"}}>
      <svg viewBox="0 0 120 52" aria-hidden="true">
        <path fill="currentColor" d="M2 12Q3 6 13 4Q23 1 34 3L53 6H73Q106 -1 116 7Q121 26 116 45Q106 53 73 46H53L34 49Q23 51 13 48Q3 46 2 40Q-1 26 2 12Z"/>
        <path fill="#171a1c" d="M38 9Q52 4 84 9L101 15Q104 26 101 37L84 43Q52 48 38 43Q31 26 38 9Z"/>
        <path fill="currentColor" d="M54 14Q76 10 83 15L85 37Q76 42 54 38Q50 26 54 14ZM42 7L56 15V17L40 9ZM42 45L56 37V35L40 43Z"/>
        <path fill="none" stroke="#fff" opacity=".52" d="M16 6L36 7M16 46L36 45M55 16Q67 13 80 16M93 6L111 7"/>
        <path stroke="#fff" strokeWidth="2.5" d="M6 13L16 7M6 39L16 45"/>
        <path stroke="#a52d1d" strokeWidth="2.5" d="M115 10V42"/>
      </svg>
    </i>
  </div>)}</div>;
}
