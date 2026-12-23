"use client";
import { modelURL, type ModelSource } from "../studio/model";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { chapters } from "../studio/chapters";
import type { FinaleState } from "../studio/finale";
import { SceneViewport } from "./Runtime";
import { useConfiguration } from "./Configuration";

function Silhouette(){
  return <svg className="finale-profile" viewBox="0 0 500 130" aria-hidden="true">
    <path d="M8 98 15 70Q31 53 145 43L207 12Q228 3 282 7Q314 8 360 31L443 44L486 45L483 57L492 89L474 99L438 104A45 45 0 0 0 348 104H152A45 45 0 0 0 62 104Z" fill="var(--obsidian)" stroke="var(--champagne)" strokeWidth="3"/>
    <path d="M163 44L216 16Q274 1 345 33ZM21 73L62 61L47 72Z" fill="var(--champagne)"/>
    {[107,393].map(x=><g key={x}><circle cx={x} cy="90" r="38" fill="var(--obsidian)"/>
      <circle cx={x} cy="90" r="26" fill="none" stroke="var(--titanium)" strokeWidth="4"/></g>)}
  </svg>;
}

function Finale({model}:{model?:ModelSource}){
  const {choice}=useConfiguration();
  const state=useRef<FinaleState>({choice,position:50});
  const [interactive,setInteractive]=useState(false);
  useLayoutEffect(()=>{state.current.choice=choice;},[choice]);
  useEffect(()=>{
    const media=matchMedia("(min-width: 901px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    function sync(){state.current.position=50;setInteractive(media.matches);}
    sync();
    media.addEventListener("change",sync);
    return ()=>media.removeEventListener("change",sync);
  },[]);
  const load=useCallback(async(signal:AbortSignal)=>{
    const {prepareFinale}=await import("../studio/finale");
    return prepareFinale(modelURL(model!),signal,state.current);
  },[model]);
  return <div className="finale">
    <svg className="finale-type" aria-hidden="true" viewBox="0 0 1200 158">
      <defs>
        <linearGradient id="illuminated" x2="0" y2="1">
          <stop stopColor="var(--ivory)"/><stop offset=".55" stopColor="var(--champagne)"/><stop offset="1" stopColor="#6c5d4f"/>
        </linearGradient>
      </defs>
      <text x="0" y="143" textLength="1200" lengthAdjust="spacingAndGlyphs" fill="url(#illuminated)">MONOLITH</text>
    </svg>
    <div className="finale-lane">
      {model && interactive?<SceneViewport id="finale" load={load}><Silhouette/></SceneViewport>:<Silhouette/>}
    </div>
    {model && interactive && <label className="finale-control">
      <input type="range" min="0" max="100" defaultValue="50" aria-label="Grand Tourer position"
        aria-describedby="finale-help" onChange={e=>{state.current.position=e.currentTarget.valueAsNumber;}}/>
      <span id="finale-help">↔　Drag or use arrow keys</span>
    </label>}
  </div>;
}

export function Footer({model}:{model?:ModelSource}){
  const credits=useRef<HTMLDialogElement>(null);
  return <footer className="studio-footer">
    <div className="wrap">
      <div className="footer-links">
        <div>
          <a className="brand" href="#top">
            <svg width="43" height="26" viewBox="0 0 54 30" aria-hidden="true">
              <path fill="currentColor" d="M0 28 15 2h8L8 28zm13 0L28 2h8L21 28zm13 0L39 6l14 22h-9l-5-9-5 9z"/>
            </svg>Monolith Motor Studio
          </a>
        </div>
        <nav aria-label="Showroom navigation">
          {[0,1,3,4].map(i=><a key={i} href={"#"+chapters[i][0]}>{chapters[i][1]}</a>)}
        </nav>
        <nav aria-label="Collection navigation">
          <a href="#collection">Vehicle collection</a>
          <a href="#performance">Compare performance</a>
          <button aria-haspopup="dialog" onClick={()=>credits.current?.showModal()}>Asset credits ↗</button>
        </nav>
        <a href="#enquiry" className="button">Test-drive enquiry ↗</a>
      </div>
      <Finale model={model}/>
      <div className="footer-base row">
        <p>Independent portfolio concept. No manufacturer affiliation or dealership services.</p>
        <a href="#top">Back to top ↑</a>
      </div>
    </div>
    <dialog className="asset-credits" aria-labelledby="credit-title" ref={credits} data-lenis-prevent="">
      <div className="row"><h2 id="credit-title">Asset credits</h2>
        <button onClick={()=>credits.current?.close()} aria-label="Close asset credits">Close ×</button></div>
      <dl>
        <dt>Grand Tourer &amp; exhibition</dt>
        <dd>Original MONOLITH concept geometry, studio renders, vector illustrations and architectural scenes. Rendered with Three.js.</dd>
        <dt>Hero poster &amp; editorial stills</dt>
        <dd>Fictional vehicle studies generated for this project with OpenAI image generation.</dd>
        <dt>Grand Tourer motion study</dt>
        <dd>Original silent camera animation rendered from the MONOLITH concept GLB using Blender. No manufacturer footage.</dd>
        <dt>Typography</dt>
        <dd>Archivo and Manrope by their respective project authors. Distributed through Fontsource under the SIL Open Font License 1.1.</dd>
        <dt>Vehicle specifications</dt>
        <dd>Manufacturer figures from Porsche, Ferrari and Lamborghini. Each model links to its source in the comparison.</dd>
      </dl>
      <a href="#performance" onClick={()=>credits.current?.close()}>View comparison sources ↑</a>
    </dialog>
  </footer>;
}
