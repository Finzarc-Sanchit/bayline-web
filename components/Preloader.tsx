"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";

function firstFrame(pane: HTMLElement, signal: AbortSignal) {
  const canvas = document.querySelector("canvas.studio-surface")!;
  return new Promise<void>(resolve => {
    const observer = new MutationObserver(check);
    function check() {
      if (signal.aborted || pane.hasAttribute("data-rendered") ||
          pane.dataset.sceneState === "failed" || canvas.hasAttribute("data-unavailable")) {
        observer.disconnect();
        resolve();
      }
    }
    observer.observe(pane, {attributes:true});
    observer.observe(canvas, {attributes:true, attributeFilter:["data-unavailable"]});
    signal.addEventListener("abort", check, {once:true});
    check();
  });
}

function essentials(signal: AbortSignal) {
  const pane = document.querySelector<HTMLElement>(".hero .scene-viewport");
  const poster = document.querySelector<HTMLImageElement>(".hero img");
  return [
    document.fonts.load('560 64px "Archivo Variable"', "MONOLITH"),
    document.fonts.load('650 14px "Manrope Variable"', "Motor Studio"),
    ...(pane && !matchMedia("(prefers-reduced-motion: reduce)").matches ? [firstFrame(pane, signal)] : []),
    ...(poster ? [poster.decode()] : []),
  ];
}

export function Preloader() {
  const dialog = useRef<HTMLDialogElement>(null);
  const skip = useRef<() => void>(() => {});
  const [done, setDone] = useState(false);
  const [progress, setProgress] = useState(0);

  useLayoutEffect(() => {
    const panel = dialog.current!;
    if (location.hash || window.scrollY > 0) {
      window.dispatchEvent(new Event("studio:reveal"));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Skip before paint at restored positions.
      setDone(true);
      return;
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    let closed = false;
    let reveal: gsap.core.Timeline | undefined;
    const timeout = window.setTimeout(close, 6500);

    function close() {
      if (closed) return;
      closed = true;
      controller.abort();
      clearTimeout(timeout);
      reveal?.kill();
      motion.removeEventListener("change", close);
      panel.close();
      window.dispatchEvent(new Event("studio:reveal"));
      setDone(true);
    }

    function finish() {
      if (motion.matches) return close();
      reveal = gsap.timeline({ onComplete: close })
        .to(".entry-mark", { y: -10, opacity: 0, duration: .24, ease: "power2.in" }, 0)
        .to(panel, { clipPath: "inset(0% 0% 100% 0%)", duration: .68, ease: "power3.inOut" }, 0);
    }

    skip.current = close;
    motion.addEventListener("change", close);
    try {
      panel.showModal();
      const tasks = essentials(controller.signal);
      let settled = 0;
      function complete() {
        if (closed) return;
        setProgress(Math.round(++settled / tasks.length * 100));
        if (settled === tasks.length) finish();
      }
      // A failed resource hands off to its static fallback without blocking the page.
      tasks.forEach(task => task.then(complete, complete));
    } catch {
      close();
    }
    return () => {
      closed = true;
      controller.abort();
      motion.removeEventListener("change", close);
      clearTimeout(timeout);
      reveal?.kill();
      panel.close();
    };
  }, []);

  if (done) return null;
  return <dialog ref={dialog} className="entry" aria-label="Opening Monolith Motor Studio"
    data-lenis-prevent="" onCancel={() => skip.current()}>
    <div className="entry-mark">
      <strong>Monolith</strong>
      <div className="track" role="progressbar" aria-label="Essential assets" aria-valuenow={progress}>
        <span style={{transform: `scaleX(${progress / 100})`}}/>
      </div>
      <div className="row label"><span>Motor Studio</span><span>{progress}%</span></div>
    </div>
    <button type="button" onClick={() => skip.current()}>Skip intro <span aria-hidden="true">↗</span></button>
  </dialog>;
}



