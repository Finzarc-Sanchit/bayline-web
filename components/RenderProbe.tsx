"use client";

import { useState } from "react";
import { SceneViewport } from "./Runtime";
import type { SceneLoader } from "../studio/registry";

function loader(elevation: number): SceneLoader {
  return async signal => {
    const { testScene } = await import("../studio/test-scene");
    signal.throwIfAborted();
    return () => testScene(elevation);
  };
}

const front = loader(0);
const overhead = loader(3);

function Poster() {
  return <svg viewBox="0 0 100 100" height="100%" role="img" aria-label="Static cube">
    <path fill="#90755a" d="M20 33 50 18 80 33 80 68 50 84 20 68Z"/>
    <path fill="#dec299" d="M20 33 50 18 80 33 50 49Z"/>
    <path fill="#544535" d="M50 49 80 33 80 68 50 84Z"/>
  </svg>;
}

export function RenderProbe() {
  const [mounted, setMounted] = useState(true);
  return <main className="wrap" style={{ minHeight: "320vh" }}>
    <button className="button" onClick={() => setMounted(value => !value)}>
      {mounted ? "Unmount" : "Mount"} test scenes
    </button>
    {mounted && <>
      <SceneViewport id="front" load={front}><Poster/></SceneViewport>
      <div style={{ height: "6vh" }}/>
      <SceneViewport id="overhead" load={overhead}><Poster/></SceneViewport>
    </>}
  </main>;
}
