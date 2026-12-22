import { studies } from "./exhibition";

// Export contract from scripts/tourer.mjs. Both names must match before editing.
export const tourer = {
  id: "monolith-gt",
  paint: { mesh: "bodyPaint", material: "bodyPaint" },
  headlights: { mesh: "lights_front", material: "lights_front" },
  wheelVariants: [],
} as const;

export const paints = [
  ...studies.map(({name,paint})=>({ name, paint })),
  { name: "Porcelain", paint: 0xe5e2d9 },
  { name: "Graphite", paint: 0x45494e },
  { name: "Obsidian", paint: 0x15151a },
  { name: "Juniper", paint: 0x1d5146 },
  { name: "Copper", paint: 0xbb5c2d },
];

export function hex(index:number) {
  return "#"+paints[index].paint.toString(16).padStart(6,"0");
}

export const defaults = {
  vehicle: String(tourer.id), paint:0, metallic:.81, roughness:.205, lights:true,
};
export type Configuration = typeof defaults;

export const views = {
  "Front": [-Math.PI/2,.09],
  "Rear": [Math.PI/2,.09],
  "Side": [0,.055],
  "Top": [0,Math.PI/2],
  "Three-quarter": [-.64,.19],
} as const;
export type View = keyof typeof views;
export function initialCamera() {
  const [yaw,pitch]=views["Three-quarter"];
  return {yaw:Number(yaw),pitch:Number(pitch),zoom:1};
}
export type CameraState = ReturnType<typeof initialCamera>;
