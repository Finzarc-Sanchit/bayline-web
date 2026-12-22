"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { SceneRegistry, type SceneLoader } from "../studio/registry";
import type { mountRenderer } from "../studio/renderer";

const RegistryContext = createContext<SceneRegistry | null>(null);

export function SceneViewport({ id, load, children }: {
  id: string; load: SceneLoader; children: ReactNode;
}) {
  const registry = useContext(RegistryContext);
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (registry && node.current) return registry.register({ node: node.current, load });
  }, [registry, load]);
  return <div ref={node} data-pane={id} className="scene-viewport">
    <div className="scene-poster">{children}</div>
  </div>;
}

export function Runtime({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [registry] = useState(() => new SceneRegistry());

  useEffect(() => {
    const surface = canvas.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(pointer: fine)");
    let manager: ReturnType<typeof mountRenderer>;
    let pending = false;
    let failed = false;
    let disposed = false;
    let stopClock: (() => void) | undefined;
    let generation = 0;

    function release() {
      manager?.dispose();
      manager = undefined;
    }

    function fail(error: unknown) {
      failed = true;
      surface.toggleAttribute("data-unavailable", true);
      release();
      console.warn("Using static posters", error);
    }

    async function syncScenes() {
      if (reduced.matches || !registry.entries.size) return release();
      if (manager) return manager.sync();
      if (failed || pending) return;
      pending = true;
      try {
        const { mountRenderer } = await import("../studio/renderer");
        if (disposed || reduced.matches || !registry.entries.size) return;
        manager = mountRenderer(surface, registry);
        failed = !manager;
        surface.toggleAttribute("data-unavailable", failed);
      } catch (error) { fail(error); }
      finally { pending = false; }
    }

    async function syncClock() {
      const token = ++generation;
      stopClock?.();
      stopClock = undefined;
      void syncScenes();
      if (reduced.matches) return;
      const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"), import("gsap/ScrollTrigger"), import("lenis"),
      ]);
      if (disposed || token !== generation) return;
      gsap.registerPlugin(ScrollTrigger);
      const scroll = fine.matches ? new Lenis({ autoRaf: false, anchors: { immediate: true } }) : null;
      scroll?.on("scroll", ScrollTrigger.update);
      function tick(seconds: number, ms: number) {
        if (document.hidden) return;
        scroll?.raf(seconds * 1000);
        try { manager?.tick(ms); }
        catch (error) { fail(error); }
      }
      gsap.ticker.add(tick);
      stopClock = () => {
        gsap.ticker.remove(tick);
        scroll?.destroy();
      };
    }

    const restart = () => { void syncClock().catch(fail); };
    registry.onChange = syncScenes;
    reduced.addEventListener("change", restart);
    fine.addEventListener("change", restart);
    restart();
    return () => {
      disposed = true;
      registry.onChange = undefined;
      reduced.removeEventListener("change", restart);
      fine.removeEventListener("change", restart);
      stopClock?.();
      release();
    };
  }, [registry]);

  return <RegistryContext.Provider value={registry}>
    <canvas ref={canvas} className="studio-surface" hidden aria-hidden="true" />
    {children}
  </RegistryContext.Provider>;
}


