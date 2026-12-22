"use client";
import { modelURL, type ModelSource } from "../studio/model";

import { useCallback, useEffect, useState, useRef } from "react";
import { tourer } from "../studio/finishes";
import type { TunnelState } from "../studio/tunnel";
import { useConfiguration, SelectedFinish } from "./Configuration";
import { Coupe } from "./Coupe";
import { SceneViewport } from "./Runtime";

const angles={"Perspective":-.48,"Side":0,"Front":-Math.PI/2};

function Profile(){
  return <div className="flow">
    <svg viewBox="0 0 1100 340" aria-hidden="true">
      {Array.from({length:8},(_,i)=><path key={i} d={`M0 ${150-i*13} C300 ${150-i*14} 411 ${32-i*5} 590 ${32-i*5} S910 ${119-i*10} 1100 ${119-i*10}`}/>)}
    </svg>
    <Coupe/>
  </div>;
}

export function Tunnel({model,vehicles}:{model?:ModelSource;vehicles:{id:string;model:string;manufacturer:string}[]}) {
  const {choice,change}=useConfiguration();
  const [view,setView]=useState<keyof typeof angles>("Perspective");
  const [level,setLevel]=useState(65);
  const state=useRef<TunnelState>({config:choice,intensity:.65,angle:angles.Perspective,x:0,y:0});
  useEffect(()=>{
    state.current.config=choice;state.current.intensity=level/100;state.current.angle=angles[view];
  },[state,choice,level,view]);
  const load=useCallback(async(signal:AbortSignal)=>{
    const {prepareTunnel}=await import("../studio/tunnel");
    return prepareTunnel(modelURL(model!),signal,state.current);
  },[state,model]);
  const available=choice.vehicle===tourer.id;
  return <section id="aerodynamics" className="dark" data-pane="aerodynamics" tabIndex={-1} aria-labelledby="aerodynamics-title">
    <div className="wrap row tunnel-title heading">
      <div><p className="label"><span>04</span>Aerodynamics</p><h2 id="aerodynamics-title">Wind tunnel</h2></div>
      <select aria-label="Wind tunnel vehicle" value={choice.vehicle} onChange={e=>change({vehicle:e.target.value})}>
        <option value={tourer.id}>MONOLITH Grand Tourer</option>
        {vehicles.map(v=><option key={v.id} value={v.id}>{v.manufacturer} {v.model} · 3D unavailable</option>)}
      </select>
    </div>
    {available?<figure>
      <div className="tunnel-stage" onPointerMove={e=>{
        if(e.pointerType!=="mouse") return;
        const rect=e.currentTarget.getBoundingClientRect();
        state.current.x=((e.clientX-rect.left)/rect.width-.5)*7;
        state.current.y=(.5-(e.clientY-rect.top)/rect.height)*.24;
      }} onPointerLeave={()=>{state.current.y=0;}}>
        {model?<SceneViewport id="tunnel" load={load}><Profile/></SceneViewport>:<Profile/>}
      </div>
      <div className="wrap row tunnel-controls">
        <div role="group" aria-label="Tunnel camera">
          {(Object.keys(angles) as (keyof typeof angles)[]).map(name=>
            <button key={name} aria-label={name+" tunnel view"} aria-pressed={view===name} onClick={()=>setView(name)}>{name}</button>)}
        </div>
        <label className="label">Airflow intensity
          <input aria-label="Airflow intensity" type="range" min="0" max="100" value={level} onChange={e=>setLevel(+e.target.value)}/>
          <span>{level}%</span>
        </label>
      </div>
      <figcaption className="wrap"><SelectedFinish/> · Conceptual airflow · No CFD or pressure measurements.</figcaption>
    </figure>:<div className="wrap tunnel-empty">
      <p>This vehicle has no available 3D model for the wind tunnel.</p>
      <button className="button" onClick={()=>change({vehicle:tourer.id})}>Load Grand Tourer</button>
    </div>}
  </section>;
}
