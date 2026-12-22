import { type Asset, resolveAsset } from "./assets";

type Part = "bodyPaint" | "glass" | "wheels" | "tyres" | "lights";
type Surface = {
  slots: string[];
  metalness: number;
  roughness: number;
  clearcoat?: number;
  transmission?: number;
  emissiveIntensity?: number;
};

export type Vehicle = {
  id: string;
  manufacturer: string;
  model: string;
  description: string;
  specifications: {
    source: `https://${string}`;
    power: { value: number; unit: "PS" | "CV"; scope: "engine" | "combined" };
    zeroTo100KmhSeconds: number;
    topSpeedKmh: { value: number; qualifier: "=" | ">" } | null;
  };
  paints: { name: string; srgb: `#${string}`; source: string }[];
  materials: Record<Part, Surface> | null;
  optimized: Asset<"models/optimized"> | null;
  low: Asset<"models/low"> | null;
  poster: Asset<"posters"> | null;
  textures: Asset<"textures">[];
  gallery: Asset<"gallery">[];
  video: Asset<"video">[];
  audio: Asset<"audio">[];
};

function target(data: Pick<Vehicle, "id" | "manufacturer" | "model" | "description" | "specifications"> &
  Partial<Vehicle>): Vehicle {
  return {
    paints: [], materials: null, ...data,
    optimized: resolveAsset(data.optimized ?? null),
    low: resolveAsset(data.low ?? null),
    poster: resolveAsset(data.poster ?? null),
    textures: (data.textures ?? []).filter(item => resolveAsset(item)),
    gallery: (data.gallery ?? []).filter(item => resolveAsset(item)),
    video: (data.video ?? []).filter(item => resolveAsset(item)),
    audio: (data.audio ?? []).filter(item => resolveAsset(item)),
  };
}

export const vehicles = [
  target({
    id: "porsche-911-gt3-rs", manufacturer: "Porsche", model: "911 GT3 RS",
    description: "The familiar sloping roof meets a towering rear wing. Every opening gives the air a job.",
    specifications: {
      source: "https://newsroom.porsche.com/de/2022/produkte/porsche-911-gt3-rs-weltpremiere-29178.html",
      power: { value: 525, unit: "PS", scope: "engine" },
      zeroTo100KmhSeconds: 3.2, topSpeedKmh: { value: 296, qualifier: "=" },
    },
  }),
  target({
    id: "ferrari-sf90-stradale", manufacturer: "Ferrari", model: "SF90 Stradale",
    description: "A low nose and a tightly drawn cockpit wrap around a V8 and three electric motors.",
    specifications: {
      source: "https://cdn.ferrari.com/cms/network/media/pdf/pr_ferrari_sf90_stradale_gbr.pdf",
      power: { value: 1000, unit: "CV", scope: "combined" },
      zeroTo100KmhSeconds: 2.5, topSpeedKmh: { value: 340, qualifier: "=" },
    },
  }),
  target({
    id: "lamborghini-revuelto", manufacturer: "Lamborghini", model: "Revuelto",
    description: "Sharp creases lead from the Y-shaped lights to the exposed V12 behind the cabin.",
    specifications: {
      source: "https://www.lamborghini.com/en-en/models/revuelto-models/revuelto",
      power: { value: 1015, unit: "CV", scope: "combined" },
      zeroTo100KmhSeconds: 2.5, topSpeedKmh: { value: 350, qualifier: ">" },
    },
  }),
];

export function selectModel(vehicle: Vehicle, preferLow = false) {
  return preferLow ? vehicle.low ?? vehicle.optimized : vehicle.optimized ?? vehicle.low;
}


