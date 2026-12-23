"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { EditorialItem } from "../studio/assets";
import { AssetImage } from "./AssetImage";

const number=(n:number)=>String(n).padStart(2,"0");

function Film({item}:{item:EditorialItem}){
  const node=useRef<HTMLVideoElement>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const video=node.current;
    if(!video) return;
    const pause=()=>video.pause();
    const visibility=()=>{if(document.hidden) pause();};
    const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting) pause();});
    observer.observe(video);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      pause();
      observer.disconnect();
      document.removeEventListener("visibilitychange",visibility);
    };
  },[failed]);
  return failed?<div className="film-fallback">
    <AssetImage src={item.still} alt={item.alt}/>
    <p role="status">Film unavailable · still preview</p>
  </div>:<video ref={node} controls muted playsInline preload="metadata"
    src={item.clip} poster={item.still} aria-label={item.alt} onError={()=>setFailed(true)}/>;
}

function Arrows({step}:{step:(direction:number)=>void}){
  return <div className="folio-arrows">
    <button aria-label="Previous study" onClick={()=>step(-1)}>←</button>
    <button aria-label="Next study" onClick={()=>step(1)}>→</button>
  </div>;
}

export function EditorialGallery({items}:{items:EditorialItem[]}){
  const rail=useRef<HTMLDivElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const [active,setActive]=useState(0);
  const [viewer,setViewer]=useState<number|null>(null);
  const touch=useRef<[number,number]|null>(null);
  const target=useRef<number|null>(null);
  const count=items.length;
  const current=viewer===null?null:items[viewer];

  useEffect(()=>{
    const track=rail.current;
    if(!track || !count) return;
    const slides=Array.from(track.querySelectorAll("figure"));
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    function sync(){
      const width=slides[1]?slides[1].offsetLeft-slides[0].offsetLeft:slides[0].offsetWidth;
      const position=track!.scrollLeft/width;
      setActive(Math.max(0,Math.min(count-1,Math.round(position))));
      slides.forEach((slide,i)=>{
        const shift=motion.matches?0:Math.max(-1,Math.min(1,position-i))*2;
        slide.style.setProperty("--drift",shift+"%");
      });
    }
    const clear=()=>{target.current=null;};
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        entry.target.classList.add("exposed");
        observer.unobserve(entry.target);
      }
    },{threshold:.12});
    slides.forEach(slide=>observer.observe(slide));
    const resize=new ResizeObserver(sync);
    resize.observe(track);
    track.addEventListener("scroll",sync);
    track.addEventListener("scrollend",clear);
    track.addEventListener("pointerdown",clear);
    track.addEventListener("wheel",clear);
    motion.addEventListener("change",sync);
    sync();
    return ()=>{
      resize.disconnect();observer.disconnect();
      track.removeEventListener("scroll",sync);
      track.removeEventListener("scrollend",clear);
      track.removeEventListener("pointerdown",clear);
      track.removeEventListener("wheel",clear);
      motion.removeEventListener("change",sync);
    };
  },[count]);

  function go(index:number,focus=false){
    const next=(index+count)%count;
    if(viewer!==null){setViewer(next);return;}
    positionRail(next,focus);
  }
  function positionRail(next:number,focus:boolean){
    const track=rail.current!;
    const slides=track.querySelectorAll("figure");
    target.current=next;
    track.scrollTo({left:slides[next].offsetLeft-slides[0].offsetLeft,behavior:focus?"instant":"auto"});
    if(focus) slides[next].querySelector("button")?.focus({preventScroll:true});
  }
  const step=(delta:number)=>go((viewer??target.current??active)+delta);
  function keys(e:KeyboardEvent){
    if(e.target instanceof HTMLVideoElement || e.altKey || e.ctrlKey || e.metaKey) return;
    const index=viewer??target.current??active;
    const dest=({ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:count-1} as Record<string,number>)[e.key];
    if(dest===undefined) return;
    e.preventDefault();
    go(dest,!!rail.current?.contains(e.target as Node));
  }

  return <section id="gallery" data-pane="gallery" className="dark" tabIndex={-1}
    aria-labelledby="gallery-title" onKeyDown={keys}>
    <div className="wrap row heading">
      <div><p className="label"><span>05</span>Gallery</p><h2 id="gallery-title">Close studies</h2></div>
      {count>1 && <Arrows step={step}/>}
    </div>
    {!count?<p className="wrap">Gallery unavailable</p>:<>
      <div className="folio" ref={rail} data-lenis-prevent-horizontal="" role="group" aria-label="Grand Tourer studies">
        {items.map(({key,name,alt,still,clip},i)=><figure key={key} data-current={i===active?true:undefined}>
          <button className="folio-frame" aria-label={(clip?"Play ":"Enlarge ")+name} aria-haspopup="dialog"
            onClick={()=>{setViewer(i);dialog.current?.showModal();}}>
            <AssetImage src={still} alt={alt}/>
            <span aria-hidden="true">{clip?"▷":"↗"}</span>
          </button>
          <figcaption>{name}</figcaption>
        </figure>)}
      </div>
      <div className="wrap row folio-index">
        <span aria-live="polite">{number(active+1)} / {number(count)}</span>
        <div><i style={{width:100/count+"%",transform:"translateX("+active*100+"%)"}}/></div>
        <span>Grand Tourer</span>
      </div>
    </>}
    <dialog ref={dialog} className="folio-view" aria-label="Full-screen gallery" data-lenis-prevent=""
      onClose={()=>{
        setViewer(null);
        if(viewer!==null) positionRail(viewer,true);
      }}>
      <div className="row">
        <span className="label">Grand Tourer</span>
        <button onClick={()=>dialog.current?.close()} aria-label="Close full-screen gallery">Close <span aria-hidden="true">×</span></button>
      </div>
      {current && <>
        <div className="folio-media" key={current.key} onTouchStart={e=>{
          touch.current=e.touches.length===1 && !current.clip?[e.touches[0].clientX,e.touches[0].clientY]:null;
        }} onTouchEnd={e=>{
          if(!touch.current) return;
          const dx=e.changedTouches[0].clientX-touch.current[0],dy=e.changedTouches[0].clientY-touch.current[1];
          if(Math.abs(dx)>Math.max(45,Math.abs(dy)*1.5)) step(dx<0?1:-1);
          touch.current=null;
        }}>
          {current.clip?<Film item={current}/>:<AssetImage src={current.still} alt={current.alt}/>}
        </div>
        <div className="row">
          <p aria-live="polite">{number(viewer!+1)} / {number(count)}　{current.name}</p>
          {count>1 && <Arrows step={step}/>}
        </div>
      </>}
    </dialog>
  </section>;
}
