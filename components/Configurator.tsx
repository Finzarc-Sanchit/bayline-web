"use client";
import { modelURL, type ModelSource } from "../studio/model";

import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { SceneViewport } from "./Runtime";
import { useConfiguration } from "./Configuration";
import { Figures } from "./Exhibition";
import { AssetImage } from "./AssetImage";
import { hex, initialCamera, paints, tourer, views, type View } from "../studio/finishes";
import type { Vehicle } from "../studio/vehicles";

type Point={x:number;y:number};
function distance(points:Map<number,Point>) {
  const [a,b]=Array.from(points.values());
  return Math.hypot(a.x-b.x,a.y-b.y);
}
function clamp(value:number,min:number,max:number){return Math.max(min,Math.min(max,value));}

function Studio({url,posters}:{url:ModelSource;posters:(string | undefined)[]}) {
  const {choice,change}=useConfiguration();
  const current=useRef(choice);
  useLayoutEffect(()=>{current.current=choice;},[choice]);
  const camera=useRef(initialCamera());
  const pointers=useRef(new Map<number,Point>());
  const [view,setView]=useState<View | null>("Three-quarter");
  const [zoom,setZoom]=useState(1);
  const [lamps,setLamps]=useState(false);
  const load=useCallback(async(signal:AbortSignal)=>{
    const {prepareStudio}=await import("../studio/configurator");
    return prepareStudio(modelURL(url),signal,camera.current,()=>current.current,setLamps);
  },[url]);

  function magnify(next:number) {
    camera.current.zoom=clamp(next,.78,1.68);
    setZoom(camera.current.zoom);
  }
  function preset(name:View) {
    const [yaw,pitch]=views[name];
    Object.assign(camera.current,{yaw,pitch});
    setView(name);
  }
  function start(event:PointerEvent<HTMLDivElement>) {
    if(event.button!==0 || !event.currentTarget.querySelector("[data-rendered]")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId,{x:event.clientX,y:event.clientY});
  }
  function move(event:PointerEvent<HTMLDivElement>) {
    const points=pointers.current, previous=points.get(event.pointerId);
    if(!previous) return;
    const before=points.size===2?distance(points):0;
    const x=event.clientX,y=event.clientY;
    points.set(event.pointerId,{x,y});
    if(points.size===2 && before>1) {
      magnify(camera.current.zoom*distance(points)/before);
    } else if(points.size===1) {
      camera.current.yaw-=(x-previous.x)*5/event.currentTarget.clientWidth;
      camera.current.pitch=clamp(camera.current.pitch+(y-previous.y)*.007,.025,Math.PI/2);
      setView(null);
    }
  }
  const paint=paints[choice.paint];
  return <>
    <div className="studio-view" onPointerDown={start} onPointerMove={move}
      onLostPointerCapture={e=>pointers.current.delete(e.pointerId)}
      onPointerCancel={e=>pointers.current.delete(e.pointerId)}
      onPointerUp={e=>pointers.current.delete(e.pointerId)}
      aria-label="Grand Tourer. Drag to orbit, pinch to zoom." role="group">
      <SceneViewport id="configurator" load={load}>
        <AssetImage src={posters[choice.paint]} alt={paint.name+" Grand Tourer studio preview"}/>
      </SceneViewport>
    </div>
    <div className="studio-tools wrap">
      <div className="angles" role="group" aria-label="Camera positions">
        {(Object.keys(views) as View[]).map(name=>
          <button key={name} onClick={()=>preset(name)} aria-pressed={view===name}>{name}</button>)}
      </div>
      <div className="lens">
        <button aria-label="Zoom out" disabled={zoom<=.78} onClick={()=>magnify(zoom-.15)}>−</button>
        <output aria-label="Zoom">{Math.round(zoom*100)}%</output>
        <button aria-label="Zoom in" disabled={zoom>=1.68} onClick={()=>magnify(zoom+.15)}>+</button>
        <button onClick={()=>{preset("Three-quarter");magnify(1);}}>Reset camera</button>
      </div>
    </div>
    <div className="finish-panel">
      <div className="wrap finish-grid">
        <fieldset>
          <legend className="label">Body paint</legend>
          <div className="swatches">
            {paints.map(({name},i)=><label key={name} title={name}>
              <input type="radio" name="paint" aria-label={name+" bodywork"}
                checked={choice.paint===i} onChange={()=>change({paint:i})}/>
              <span style={{backgroundColor:hex(i)}}/>
            </label>)}
          </div>
          <p aria-live="polite">{paint.name}</p>
        </fieldset>
        <div className="properties">
          {(["metallic","roughness"] as const).map(key=>
            <label key={key}>{key}
              <input type="range" aria-label={key} min={key==="metallic"?0:.08} max={key==="metallic"?1:.85}
                step=".005" value={choice[key]} onChange={e=>change({[key]:e.target.valueAsNumber})}/>
              <output>{Math.round(choice[key]*100)}%</output>
            </label>)}
        </div>
        {lamps && <button className="headlights" role="switch" aria-checked={choice.lights}
          onClick={()=>change({lights:!choice.lights})}>Headlights <span/></button>}
      </div>
    </div>
    <p className="studio-fallback wrap">Static paint preview</p>
  </>;
}

export function Configurator({model,posters,vehicles}:{
  model?:ModelSource; posters:(string | undefined)[]; vehicles:Vehicle[];
}) {
  const {choice,change}=useConfiguration();
  const selected=vehicles.find(v=>v.id===choice.vehicle);
  const ids=[tourer.id,...vehicles.map(v=>v.id)];
  const index=ids.indexOf(choice.vehicle);

  return <section id="configurator" className="dark" aria-labelledby="configurator-title" tabIndex={-1}>
    <div className="studio-bar wrap row">
      <div aria-live="polite">
        <p className="label">02 / {selected?.manufacturer ?? "Monolith"}</p>
        <h2 id="configurator-title">{selected?.model ?? "Grand Tourer"}</h2>
      </div>
      <div className="model-picker" role="group" aria-label="Vehicle selection">
        <button aria-label="Previous model" onClick={()=>change({vehicle:ids[(index+ids.length-1)%ids.length]})}>←</button>
        <span>0{index+1} / 0{ids.length}</span>
        <button aria-label="Next model" onClick={()=>change({vehicle:ids[(index+1)%ids.length]})}>→</button>
      </div>
    </div>
    {selected ? <div className="profile-note wrap">
      <p>Configuration unavailable for this model.</p>
      <Figures profile={selected}/>
      <button className="button" onClick={()=>change({vehicle:tourer.id})}>Configure Grand Tourer</button>
    </div> : model ? <Studio url={model} posters={posters}/> :
      <div className="wrap"><AssetImage src={posters[choice.paint]} alt="Grand Tourer study"/></div>}
  </section>;
}
