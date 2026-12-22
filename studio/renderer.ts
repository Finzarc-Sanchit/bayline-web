import { WebGLRenderer } from "three";
import type { Registration, Room, SceneRegistry } from "./registry";
import { Resolution } from "./quality";

type Phase = "idle" | "loading" | "ready" | "built" | "failed";

class Pane {
  private controller = new AbortController();
  private build?: () => Room;
  private room?: Room;
  private aspect = 0;
  private last?:DOMRect;
  private active = false;
  private phase: Phase = "idle";
  get state() { return this.phase; }

  private set state(value: Phase) {
    this.phase = value;
    this.entry.node.dataset.sceneState = value;
  }

  constructor(readonly entry: Registration) {}

  async load() {
    this.state = "loading";
    const { signal } = this.controller;
    try {
      const build = await this.entry.load(signal);
      if (signal.aborted) return;
      this.build = build;
      this.state = "ready";
    } catch (error) {
      if (!signal.aborted) this.fail(error);
    }
  }

  initialize(warmup?:WebGLRenderer) {
    this.room = this.build!();
    this.build = undefined;
    this.state = "built";
    // Prepare the first scroll transition without drawing the hidden showroom.
    if(warmup && this.entry.node.dataset.pane==="showroom"){
      void warmup.compileAsync(this.room.scene,this.room.camera).catch(()=> {
        // The normal first render can still compile on demand.
      });
    }
  }

  dirty(rect:DOMRect){
    if(!this.active || !this.last)return true;
    const {left,top,width,height}=this.last;
    return rect.left!==left || rect.top!==top || rect.width!==width || rect.height!==height ||
      (this.room?.needsFrame?.() ?? true);
  }

  draw(renderer: WebGLRenderer, rect: DOMRect, w: number, h: number, dt: number) {
    const room = this.room!;
    const { left, right, top, bottom, width, height } = rect;
    if (this.aspect !== width / height) {
      this.aspect = width / height;
      room.resize(this.aspect);
    }
    room.update(this.active ? dt : 0, (h - top) / (h + height));
    // Keep the full projection when the pane crosses a screen edge.
    renderer.setViewport(left, h - bottom, width, height);
    const x = Math.max(0, left), y = Math.max(0, h - bottom);
    renderer.setScissor(x, y, Math.min(w, right) - x, Math.min(h, h - top) - y);
    renderer.clearDepth();
    renderer.render(room.scene, room.camera);
    this.last=rect;
  }

  visible(value: boolean) {
    if (this.active === value) return;
    this.active = value;
    this.entry.node.toggleAttribute("data-rendered", value);
  }

  fail(error: unknown) {
    console.warn("Scene unavailable", this.entry.node.dataset.pane, error);
    this.dispose();
    this.state = "failed";
  }

  dispose() {
    this.visible(false);
    delete this.entry.node.dataset.sceneState;
    this.controller.abort();
    this.build = undefined;
    try { this.room?.dispose(); }
    catch (error) { console.warn("Scene cleanup failed", error); }
    this.room = undefined;
  }
}

export function mountRenderer(canvas: HTMLCanvasElement, registry: SceneRegistry, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.autoClear = false;
  const panes = new Map<Registration, Pane>();
  const header=document.querySelector('header');
  const coarse = matchMedia("(pointer: coarse)");
  const quality = new Resolution();
  let lost = false;
  let lastCount=0;
  let width = 0, height = 0, ratio = 0;

  function sync() {
    for (const [entry, pane] of panes) {
      if (!registry.entries.has(entry)) {
        panes.delete(entry);
        pane.dispose();
      }
    }
    for (const entry of registry.entries) {
      if (!panes.has(entry)) panes.set(entry, new Pane(entry));
    }
  }

  function pause() {
    canvas.hidden = true;
    panes.forEach(pane => pane.visible(false));
  }

  function onLoss(event: Event) {
    event.preventDefault();
    lost = true;
    pause();
  }

  function onRestore() {
    // Three rebuilds internal GL state first. Re-upload live resources on draw.
    lost = false;
    ratio = 0;
  }

  canvas.addEventListener("webglcontextlost", onLoss);
  canvas.addEventListener("webglcontextrestored", onRestore);
  sync();

  function tick(ms: number) {
    if (lost || document.hidden) return;
    // Batch reads before touching renderer state or poster visibility.
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    const covered=header?.offsetHeight??0;
    const boxes = Array.from(panes.values(), pane => ({
      pane, rect: pane.entry.node.getBoundingClientRect(),
    }));
    const visible = boxes.filter(({rect: r}) => r.width && r.height &&
      r.right > 0 && r.left < w && r.bottom > covered+1.5 && r.top < h-.5);
    const warm = boxes.filter(({rect: r}) => r.width && r.height &&
      r.right > 0 && r.left < w && r.bottom > -h / 2 && r.top < h * 1.5);
    const queue = [...visible, ...warm];
    const next = queue.find(({pane}) => pane.state === "idle");
    if (next) void next.pane.load();
    const ready = queue.find(({pane}) => pane.state === "ready");
    if (ready) {
      try { ready.pane.initialize(!coarse.matches && ready.rect.top>=h ? renderer : undefined); }
      catch (error) { ready.pane.fail(error); }
    }
    const live=visible.filter(({pane})=>pane.state==="built");
    if (!live.length) {
      if (!canvas.hidden) pause();
      return;
    }
    const cap = Math.min(devicePixelRatio, coarse.matches ? 1.25 : 2, Math.sqrt(8e6 / (w * h)));
    // Clear and redraw the whole shared surface when any view changes. A stable
    // presentation needs no submissions, including when the renderer is idle.
    if(!canvas.hidden && width===w && height===h && ratio<=cap &&
      live.length===lastCount && !live.some(({pane,rect})=>pane.dirty(rect)))return;
    const dpr = quality.sample(cap, canvas.hidden ? 0 : ms);
    if (w !== width || h !== height || ratio !== dpr) {
      width = w;
      height = h;
      ratio = dpr;
      renderer.setDrawingBufferSize(w, h, dpr);
    }
    renderer.setScissorTest(false);
    // A previous room may have left an opaque scene background in WebGL state.
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.setScissorTest(true);
    const drawn = new Set<Pane>();
    for (const {pane, rect} of live) {
      try {
        pane.draw(renderer, rect, w, h, Math.min(ms, 50) / 1000);
        drawn.add(pane);
      } catch (error) { pane.fail(error); }
    }
    if (renderer.getContext().isContextLost()) return pause();
    lastCount=drawn.size;
    canvas.hidden = !drawn.size;
    panes.forEach(pane => pane.visible(drawn.has(pane)));
  }

  function dispose() {
    canvas.removeEventListener("webglcontextlost", onLoss);
    canvas.removeEventListener("webglcontextrestored", onRestore);
    pause();
    panes.forEach(pane => pane.dispose());
    panes.clear();
    renderer.dispose();
  }

  return { tick, sync, dispose };
}
