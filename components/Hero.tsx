"use client";
import { modelURL, type ModelSource } from "../studio/model";

import { useCallback, useLayoutEffect, useRef, type MouseEvent } from "react";
import { preload } from "react-dom";
import { gsap } from "gsap";
import { SceneViewport } from "./Runtime";
import { AssetImage } from "./AssetImage";

export function Hero({ model, poster }: { model?:ModelSource; poster?: string }) {
  const warm=useCallback(()=>{
    if(model && (!location.hash || location.hash==="#top")){
      preload(modelURL(model),{as:"fetch",crossOrigin:"anonymous",fetchPriority:"high"});
    }
  },[model]);
  const root=useRef<HTMLElement>(null);
  const motion=useRef({x:0,y:0,light:0,approach:0});
  const deadline=useRef<number | undefined>(undefined);
  const travel=useRef<gsap.core.Timeline | null>(null);
  const load=useCallback(async (signal:AbortSignal)=>{
    const { prepareHero }=await import("../studio/hero");
    return prepareHero(modelURL(model!),motion.current,signal);
  },[model]);

  useLayoutEffect(()=>{
    const node=root.current!;
    const values=motion.current;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const context=gsap.context(()=>{},node);
    const reveal=()=>{
      if (reduced.matches || location.hash) { values.light=1; return; }
      context.add(()=>{
        gsap.timeline()
          .from("#wordmark", {opacity:0,clipPath:"inset(0 0 100% 0)",duration:.85,ease:"power3.out"})
          .from(".caption", {opacity:0,y:10,duration:.58,ease:"power2.out"},.18)
          .to(values,{light:1,duration:1.55,ease:"power2.out"},0);
      });
    };
    if(!location.hash && !window.scrollY && document.querySelector(".entry")) window.addEventListener("studio:reveal",reveal,{once:true});
    else reveal();
    function pointer(event:PointerEvent) {
      if (event.pointerType!=="mouse" || reduced.matches || !node.querySelector("[data-rendered]")) return;
      const rect=node.getBoundingClientRect();
      gsap.to(values,{x:2*(event.clientX-rect.left)/rect.width-1,
        y:1-2*(event.clientY-rect.top)/rect.height,duration:.85,overwrite:"auto",ease:"power2.out"});
    }
    function reset() { gsap.to(values,{x:0,y:0,duration:.8,overwrite:"auto"}); }
    function cancel() {
      clearTimeout(deadline.current);
      travel.current?.kill();
      travel.current=null;
      values.approach=0;
    }
    function stopMotion() {
      cancel();
      context.revert();
      gsap.killTweensOf(values);
      values.light=1;
    }
    node.addEventListener("pointermove",pointer);
    node.addEventListener("pointerleave",reset);
    reduced.addEventListener("change",stopMotion);
    window.addEventListener("wheel",cancel,{passive:true});
    window.addEventListener("touchmove",cancel,{passive:true});
    window.addEventListener("hashchange",cancel);
    return ()=>{
      node.removeEventListener("pointermove",pointer);
      node.removeEventListener("pointerleave",reset);
      reduced.removeEventListener("change",stopMotion);
      window.removeEventListener("wheel",cancel);
      window.removeEventListener("touchmove",cancel);
      window.removeEventListener("hashchange",cancel);
      window.removeEventListener("studio:reveal",reveal);
      stopMotion();
    };
  },[]);

  function explore(event:MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        !root.current?.querySelector("[data-rendered]")) return;
    event.preventDefault();
    // Keep Lenis from navigating until the camera has finished the approach.
    event.stopPropagation();
    if(travel.current) return;
    const values=motion.current;
    function arrive() {
      clearTimeout(deadline.current);
      travel.current?.kill();
      travel.current=null;
      location.hash="showroom";
      document.getElementById("showroom")?.focus({preventScroll:true});
      values.approach=0;
    }
    // Navigation must also complete if the GPU stalls during the approach.
    deadline.current=window.setTimeout(arrive,1500);
    travel.current=gsap.timeline({onComplete:arrive}).to(values,{approach:1,duration:.95,ease:"power2.inOut"});
  }

  const still=<AssetImage hero src={poster} alt="Monolith Grand Tourer in a concrete exhibition hall"/>;
  return <section ref={root} id="top" tabIndex={-1} className="hero" aria-labelledby="wordmark">
    {model ? <SceneViewport id="hero" load={load} preload={warm}>{still}</SceneViewport> : still}
    <h1 id="wordmark">Monolith <span>Motor Studio</span></h1>
    <div className="wrap row caption">
      <p>Engineering meets emotion.</p>
      <div className="hero-links">
        <a className="explore" href="#showroom" onClick={explore}>Explore the showroom <span aria-hidden="true">↓</span></a>
        <a href="#collection">Discover the collection <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  </section>;
}
