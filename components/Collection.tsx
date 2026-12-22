"use client";
import { modelURL, type ModelSource } from "../studio/model";

import { useCallback, useLayoutEffect, useRef } from "react";
import { hex, paints, tourer } from "../studio/finishes";
import type { Vehicle } from "../studio/vehicles";
import { SceneViewport } from "./Runtime";
import { AssetImage } from "./AssetImage";
import { useConfiguration } from "./Configuration";
import { Figures } from "./Exhibition";

export function Collection({model,posters,vehicles}:{
  model?:ModelSource;posters:(string|undefined)[];vehicles:Vehicle[];
}){
  const {choice,change}=useConfiguration();
  const config=useRef(choice);
  useLayoutEffect(()=>{config.current=choice;},[choice]);
  const load=useCallback(async(signal:AbortSignal)=>{
    const {preparePavilion}=await import("../studio/pavilion");
    return preparePavilion(modelURL(model!),signal,()=>config.current);
  },[model]);
  const paint=paints[choice.paint];
  const poster=<AssetImage src={posters[choice.paint]} alt={paint.name+" Grand Tourer exhibition preview"}/>;
  const explore=()=>change({vehicle:tourer.id});
  return <section className="light" id="collection" tabIndex={-1} aria-labelledby="collection-title">
    <div className="wrap">
      <div className="heading row">
        <div>
          <p className="label"><span>06</span>Vehicle collection</p>
          <h2 id="collection-title">The collection</h2>
        </div>
        <a href="#performance">Compare figures ↑</a>
      </div>
      <a className="pavilion" href="#configurator" aria-label="Open Grand Tourer in configurator" onClick={explore}>
        {model?<SceneViewport id="collection" load={load}>{poster}</SceneViewport>:poster}
      </a>
      <div className="collection-info">
        <div>
          <p className="label">Monolith Motor Studio</p>
          <h3>Grand Tourer</h3>
          <p>Concept · Glazed canopy · 20-spoke wheels</p>
        </div>
        <fieldset>
          <legend className="label">Paint · {paint.name}</legend>
          <div className="collection-paints">
            {paints.map(({name},index)=><label key={name} title={name}>
              <input type="radio" name="collection-paint" aria-label={name+" collection paint"}
                checked={choice.paint===index} onChange={()=>change({vehicle:tourer.id,paint:index})}/>
              <span style={{background:hex(index)}}/>
            </label>)}
          </div>
        </fieldset>
        <a href="#configurator" className="button" onClick={explore}>Explore vehicle ↗</a>
      </div>
      <p className="label profile-title">Proposed vehicles</p>
      <div className="targets">
        {vehicles.map(vehicle=><div key={vehicle.id}>
          <a className="profile-link" href="#configurator" onClick={()=>change({vehicle:vehicle.id})}
            aria-label={"Explore "+vehicle.manufacturer+" "+vehicle.model}>
            {vehicle.poster && <AssetImage src={vehicle.poster.path} alt={vehicle.model}/>}
            <span className="label">{vehicle.manufacturer}</span>
            <span className="profile-name">{vehicle.model}</span>
            <span className="row">Explore profile ↗
              {!vehicle.optimized && !vehicle.low && <small>3D model unavailable</small>}
            </span>
          </a>
          <Figures profile={vehicle}/>
        </div>)}
      </div>
    </div>
  </section>;
}
