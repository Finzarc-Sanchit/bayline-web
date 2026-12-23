import { paints } from "./finishes";
// Server-side manifest. Only resolved URLs cross the client boundary.
import { statSync } from "node:fs";
import { join } from "node:path";

type Formats = {
  "models/optimized": "glb";
  "models/low": "glb";
  environments: "hdr" | "exr";
  textures: "ktx2" | "webp";
  posters: "webp" | "avif" | "jpg";
  gallery: "webp" | "avif";
  video: "mp4" | "webm";
  audio: "ogg" | "m4a";
};

export type Asset<K extends keyof Formats> = {
  path: `/assets/${K}/${string}.${Formats[K]}`;
  source: string;
  attribution: string;
  licence: string;
};

export function resolveAsset<K extends keyof Formats>(asset: Asset<K> | null) {
  if (!asset || asset.path.includes("..") || !asset.source.trim() ||
      !asset.attribution.trim() || !asset.licence.trim()) return null;
  const file = statSync(join(process.cwd(), "public", asset.path), { throwIfNoEntry: false });
  return file?.isFile() && file.size > 0 ? asset : null;
}

const concept = {
  source: "Generated for this project with OpenAI image generation",
  attribution: "MONOLITH Motor Studio · fictional design study",
  licence: "Project-generated artwork; no third-party model licence implied",
};

export const poster = resolveAsset<"posters">({ ...concept, path: "/assets/posters/tourer.webp" });

function detail(key: string, name: string, alt: string, path: Asset<"gallery">["path"]) {
  return { key, name, alt, image: resolveAsset<"gallery">({ ...concept, path }) };
}

export const views = [
  detail("hall", "Champagne bodywork", "The grand tourer beneath a rectangular skylight", "/assets/gallery/hall.webp"),
  detail("wheel", "Brushed titanium", "Radial spokes in brushed metal", "/assets/gallery/wheel.webp"),
  detail("cabin", "Cognac leather", "Saddle leather cockpit and console", "/assets/gallery/cabin.webp"),
  detail("rear", "Light signature", "A single red light across the rear shoulder", "/assets/gallery/rear.webp"),
];

export const environment: Asset<"environments"> | null = null;

export const heroModel = resolveAsset<"models/optimized">({
  path: "/assets/models/optimized/monolith-gt.glb",
  attribution: "MONOLITH Motor Studio · original fictional exterior",
  source: "scripts/tourer.mjs",
  licence: "Original project geometry for the MONOLITH showroom",
});


export const mobileModel = resolveAsset<"models/low">({
  path: "/assets/models/low/monolith-gt.glb",
  attribution: "MONOLITH Motor Studio · original fictional exterior",
  source: "scripts/tourer.mjs --low",
  licence: "Original project geometry for the MONOLITH showroom",
});

export const tourerSource=heroModel ? {main:heroModel.path,low:mobileModel?.path} : undefined;

export const studyPosters = (["champagne","glacier","garnet"] as const).map(name =>
  resolveAsset<"posters">({
    path: `/assets/posters/study-${name}.jpg`,
    source: "Direct still from the MONOLITH Three.js gallery",
    attribution: "MONOLITH Motor Studio",
    licence: "Original project render of the Grand Tourer",
  })?.path);


export const studioPosters = paints.map(({name}) =>
  resolveAsset<"posters">({
    path: `/assets/posters/gt-${name.toLowerCase()}.jpg`,
    source: "MONOLITH configurator, default three-quarter camera and finish settings",
    attribution: "MONOLITH Motor Studio",
    licence: "Original project render of the Grand Tourer",
  })?.path);

export type EditorialItem = {
  key:string; name:string; alt:string; still:string; clip?:string;
};

// Only include films with cleared, locally available clips and matching posters.
type FilmRecord = Pick<EditorialItem,"key"|"name"|"alt"> & {
  video:Asset<"video">; poster:Asset<"posters">;
};
const motionProvenance={
  source:"Original Grand Tourer GLB rendered by scripts/render-motion.py",
  attribution:"MONOLITH Motor Studio · fictional concept",
  licence:"Original project render; no third-party automotive footage",
};
const films:FilmRecord[]=[{
  key:"studio-motion",
  name:"Grand Tourer in motion",
  alt:"Silent camera study around the champagne Grand Tourer in a sculpted studio",
  video:{...motionProvenance,path:"/assets/video/grand-tourer-motion.mp4"},
  poster:{...motionProvenance,path:"/assets/posters/grand-tourer-motion.webp"},
}];

export const editorialItems:EditorialItem[]=[
  ...views.flatMap(({key,name,alt,image})=>image?[{key,name,alt,still:image.path}]:[]),
  ...films.flatMap(({key,name,alt,video,poster})=>{
    const clip=resolveAsset(video), still=resolveAsset(poster);
    return clip && still?[{key,name,alt,still:still.path,clip:clip.path}]:[];
  }),
];
