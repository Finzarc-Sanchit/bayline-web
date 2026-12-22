import type { Camera, Scene } from "three";

export interface Room {
  scene: Scene;
  camera: Camera;
  resize(aspect: number): void;
  // Omit for continuous animation. Static rooms wake on input or viewport changes.
  needsFrame?(): boolean;
  update(deltaSeconds: number, progress: number): void;
  dispose(): void;
}

// Fetch/decode asynchronously. Defer GPU-facing construction to a shared tick.
export type SceneLoader = (signal: AbortSignal) => Promise<() => Room>;
export type Registration = { node: HTMLElement; load: SceneLoader; preload?:()=>void };

export class SceneRegistry {
  readonly entries = new Set<Registration>();
  private onChange?: () => void;
  listen(handler?:()=>void){ this.onChange=handler; }

  register(entry: Registration) {
    this.entries.add(entry);
    this.onChange?.();
    return () => {
      this.entries.delete(entry);
      this.onChange?.();
    };
  }
}
