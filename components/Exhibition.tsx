"use client";
import { modelURL, type ModelSource } from "../studio/model";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import type { Vehicle } from "../studio/vehicles";
import { studies, type Tour } from "../studio/exhibition";
import { useConfiguration } from "./Configuration";
import { tourer } from "../studio/finishes";
import { SceneViewport } from "./Runtime";
import { AssetImage } from "./AssetImage";

type Profile = Pick<Vehicle,"id"|"manufacturer"|"model"|"specifications"|"description">;

export function Figures({profile}:{profile:Profile}) {
  const {power,topSpeedKmh:speed,zeroTo100KmhSeconds,source}=profile.specifications;
  return <>
    <dl className="figures">
      <div><dt>0–100 km/h</dt><dd>{zeroTo100KmhSeconds} s</dd></div>
      <div><dt>{power.scope} power</dt><dd>{power.value} {power.unit}</dd></div>
      {speed && <div><dt>Top speed</dt><dd>{speed.qualifier===">" ? "> " : ""}{speed.value} km/h</dd></div>}
    </dl>
    <a className="source" href={source}>Manufacturer figures ↗</a>
  </>;
}

export function Exhibition({model,posters,vehicles}:{
  model?:ModelSource; posters:(string | undefined)[]; vehicles:Profile[];

}) {
  const route=useRef<HTMLElement>(null);
  const frame=useRef<HTMLDivElement>(null);
  const text=useRef<HTMLDivElement>(null);
  const tour=useRef<Tour>({position:0,profiles:false});
  const start=useRef<{x:number;y:number} | null>(null);
  const [index,setIndex]=useState(0);
  const [profiles,setProfiles]=useState(false);
  const vehicle=vehicles[index], study=studies[index];
  const {change}=useConfiguration();
  const load=useCallback(async(signal:AbortSignal)=>{
    const {prepareGallery}=await import("../studio/gallery");
    return prepareGallery(modelURL(model!),tour.current,signal);
  },[model]);

  function bounds() {
    const section=route.current!, stage=frame.current!;
    const bar=document.querySelector("header")!.offsetHeight;
    return {top:section.getBoundingClientRect().top-bar, distance:section.offsetHeight-stage.offsetHeight};
  }

  function select(next:number) {
    if(next<0 || next>=studies.length) return;
    const {top,distance}=bounds();
    change(profiles ? {vehicle:vehicles[next].id} : {vehicle:tourer.id,paint:next});
    setIndex(next);
    if(distance>0) window.scrollTo({top:scrollY+top+distance*next/2,behavior:"instant"});
  }

  useEffect(()=>{
    function scroll() {
      const {top,distance}=bounds();
      // Anchor jumps to the configurator must keep the chosen vehicle.
      if(distance>0 && top<=2 && top>=-distance-2) {
        setIndex(Math.round(Math.max(0,Math.min(1,-top/distance))*2));
      }
    }
    if (location.hash==="#showroom" && scrollY===0) route.current?.scrollIntoView();
    scroll();
    window.addEventListener("scroll",scroll,{passive:true});
    window.addEventListener("resize",scroll);
    return ()=>{
      window.removeEventListener("scroll",scroll);
      window.removeEventListener("resize",scroll);
    };
  },[]);

  useLayoutEffect(()=>{
    const state=tour.current;
    state.profiles=profiles;
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){
      state.position=index;
      return;
    }
    const panel=text.current!;
    const timeline=gsap.timeline();
    timeline.to(state,{position:index,duration:.98+.16*Math.max(0,Math.abs(index-state.position)-1),ease:"sine.inOut"},0)
      .fromTo(text.current,{opacity:0,y:10},{opacity:1,y:0,duration:.45,ease:"power2.out"},.41);
    return ()=>{timeline.kill();gsap.set(panel,{clearProps:"opacity,transform"});};
  },[index,profiles]);

  const still=profiles ? null : <AssetImage src={posters[index]} alt={study.name+" Grand Tourer in the light hall"}/>;
  return <>
    <section id="showroom" ref={route} aria-label="Virtual showroom" tabIndex={-1}
      onKeyDown={event=>{
        if(event.altKey || event.ctrlKey || event.metaKey) return;
        const destinations:Record<string,number>={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:2};
        if(Object.hasOwn(destinations,event.key)){
          event.preventDefault();
          select(destinations[event.key]);
        }
      }}>
      <div className="exhibition" ref={frame}>
        <div className="tour-stage" onTouchStart={event=>{
          const finger=event.touches[0];
          start.current=event.touches.length===1?{x:finger.clientX,y:finger.clientY}:null;
        }} onTouchCancel={()=>{start.current=null;}} onTouchEnd={event=>{
          if(!start.current) return;
          const finger=event.changedTouches[0], dx=finger.clientX-start.current.x;
          if(Math.abs(dx)>45 && Math.abs(dx)>1.6*Math.abs(finger.clientY-start.current.y)) {
            select(index+(dx<0?1:-1));
          }
          start.current=null;
        }}>
          {model ? <SceneViewport id="showroom" load={load}>{still}</SceneViewport> : still}
          {profiles && <div className="profile-type" aria-hidden="true">
            <strong>{vehicle.model.split(" ")[0]}</strong>
            <span className="label">3D preview unavailable</span>
          </div>}
        </div>
        <div className="tour-switch">
          <button aria-pressed={!profiles} onClick={()=>{ setProfiles(false); change({vehicle:tourer.id,paint:index}); }}>Studio studies</button>
          <button aria-pressed={profiles} onClick={()=>{ setProfiles(true); change({vehicle:vehicle.id}); }}>Vehicle profiles</button>
        </div>
        <div className="tour-details" ref={text} aria-live="polite" aria-atomic="true">
          <p className="label">0{index+1} / {profiles ? vehicle.manufacturer : "Monolith concept"}</p>
          <h2>{profiles ? vehicle.model : "Grand Tourer"}</h2>
          {!profiles && <h3>{study.name}</h3>}
          <p>{profiles ? vehicle.description : study.copy}</p>
          {profiles ? <Figures profile={vehicle}/> : null}
          <a href="#configurator" className="button" onClick={()=>change(profiles ?
            {vehicle:vehicle.id} : {vehicle:tourer.id,paint:index})}>View in configurator ↘</a>
        </div>
        <div className="tour-controls">
          <button aria-label="Previous vehicle" disabled={index===0} onClick={()=>select(index-1)}>←</button>
          <div role="group" aria-label="Select display">
            {studies.map((item,i)=><button key={i} aria-pressed={i===index}
              aria-label={profiles ? vehicles[i].manufacturer+" "+vehicles[i].model : item.name}
              onClick={()=>select(i)}>{profiles ? vehicles[i].manufacturer : item.name}</button>)}
          </div>
          <button aria-label="Next vehicle" disabled={index===2} onClick={()=>select(index+1)}>→</button>
        </div>
      </div>
    </section>
  </>;
}
