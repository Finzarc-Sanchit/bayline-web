# MONOLITH asset register

Inventory checked 23 December 2026. All sizes below are proposed delivery budgets unless marked actual. No target vehicle has licensed artwork, paint data or model files in this workspace.

## Target vehicles

| Registry ID | Manufacturer source | 0–100 km/h | Rated power | Top speed |
|---|---|---|---|---|
| porsche-911-gt3-rs | [Porsche 911 GT3 RS, 2022 European launch](https://newsroom.porsche.com/de/2022/produkte/porsche-911-gt3-rs-weltpremiere-29178.html) | 3.2 s | 525 PS engine | 296 km/h |
| ferrari-sf90-stradale | [Ferrari SF90 Stradale, launch specifications](https://cdn.ferrari.com/cms/network/media/pdf/pr_ferrari_sf90_stradale_gbr.pdf) | 2.5 s | 1,000 CV combined | 340 km/h |
| lamborghini-revuelto | [Lamborghini Revuelto](https://www.lamborghini.com/en-en/models/revuelto-models/revuelto) | 2.5 s | 1,015 CV combined | >350 km/h |

Figures are manufacturer claims for the cited variants. Preserve the source units, hybrid system scope and speed qualifier. Specification references grant no rights to media, badges or meshes. Verify the exact model year and trim before linking a new asset.

## Acquisition checklist

Each row applies separately to all three vehicles. Missing means no file and no confirmed licence. Folder names are relative to public/assets. These are delivery requirements, not runtime URLs.

| Asset and directory | Porsche | Ferrari | Lamborghini | Preferred format and dimensions | Target per vehicle | Proposed source |
|---|---|---|---|---|---|---|
| Exterior and cockpit, models/optimized | Missing | Missing | Missing | GLB 2.0, real metres | Meshopt, ≤200k triangles, ≤5 MB | Rights-cleared OEM mesh or commissioned artist |
| Mobile variant, models/low | Missing | Missing | Missing | GLB 2.0, identical origin and bounds | Meshopt, ≤60k triangles, ≤2 MB | Approved derivative of main mesh |
| Base colour, normal, packed occlusion/roughness/metalness and emissive maps, textures | Missing | Missing | Missing | KTX2, 2048² main, 1024² low | Mips, ≤4 MB main set, ≤1.5 MB low | Artist bake from licensed model |
| Body paint samples and surface parameters | Missing | Missing | Missing | Typed records, sRGB hex and scalar PBR values | One reviewed entry per finish | Approved colour guide and artist calibration |
| Side profile fallback, posters | Missing | Missing | Missing | WebP or AVIF, 1920×1080 | ≤300 KB | Licensed studio photo or approved model render |
| Portrait fallback, posters | Missing | Missing | Missing | WebP or AVIF, 1080×1350 | ≤180 KB | Art-directed crop with reuse rights |
| Front, rear, wheel and cockpit, gallery | Missing | Missing | Missing | WebP or AVIF, 1600×900 each | ≤220 KB each | Commissioned stills or licensed renders |
| Driving sequence, video | Missing | Missing | Missing | MP4 H.264, 1920×1080 and 1280×720 | 8–12 s, ≤6 and ≤3 MB | Cleared footage with web rights |
| Clip cover, posters | Missing | Missing | Missing | WebP, 1280×720 | ≤120 KB | Frame from cleared footage |
| Engine start, idle loop and acceleration, audio | Missing | Missing | Missing | AAC M4A or Ogg, 48 kHz | ≤10 s each, ≤192 kbps | Original or separately licensed recordings |

### Shared and supporting assets

| Asset | Availability | Preferred delivery | Optimization | Source |
|---|---|---|---|---|
| Studio reflection environment, environments | Missing | 2:1 HDR or EXR, 2048×1024 | ≤4 MB, reuse one filtered environment | Commissioned or verified CC0 HDRI |
| Showroom architecture, models/optimized and models/low | Missing | Two GLBs, metres | ≤3 MB and ≤1 MB, baked lighting | Original architectural scene |
| Vehicle-specific airflow data | Missing for all three | Sampled XYZ paths in vehicle metres | ≤500 KB per set, simplify curves | Validated simulation with usage permission |
| Ambient room loop, audio | Missing | Stereo AAC M4A, 48 kHz, 20 s | ≤128 kbps | Cleared studio recording |
| Brand mark | Available | app/icon.svg, 60×60 viewBox and inline header vector | SVG under 2 KB | Project artwork |
| Archivo and Manrope | Available | Variable WOFF2, scalable | Local Latin subsets | Installed Fontsource packages, see bundled LICENSE files |
| Illustrative profile | Available | components/Coupe.tsx, SVG 1100×340 viewBox | Reuse vector wheel geometry | Original fictional concept, schematic airflow only |

### Original Grand Tourer geometry

Available at public/assets/models/optimized/monolith-gt.glb. The 804,204-byte GLB contains 58,908 triangles including wheel instances. It is a fictional exterior without a detailed cabin. Source geometry and materials are authored directly in scripts/tourer.mjs for MONOLITH. No reference screenshots, third-party meshes, manufacturer branding or external textures are embedded. Compact devices use public/assets/models/low/monolith-gt.glb (342,300 bytes, 23,628 triangles), generated with `node scripts/tourer.mjs --low` from the same source and material names. Budget for this concept is 1 MB and 60,000 triangles.

The procedural concrete texture, environment radiance, lighting and room geometry are generated in studio/hero.ts. No HDRI or showroom GLB is downloaded. The missing inventory above applies to the separate production vehicle proposals.

### Configurator delivery

The current GT export contains the following mesh and material pairs. Exact names are required.

| Mesh | Material | Use |
|---|---|---|
| bodyPaint | bodyPaint | Clone and edit base colour, metalness and roughness |
| lights_front | lights_front | Clone and switch lens colour and emission |
| glass, trim, lights_rear | Matching original materials | Preserve |
| Wheel assemblies | wheels, tyres, trim | Preserve all four assemblies, one design |

The eight available 1280×570 JPEGs in public/assets/posters are original renders of this GLB. Each has a 100 KB budget and uses the default surface settings, front lamps on and a three-quarter view. The swatches represent studio colours designed for the fictional Grand Tourer.

| Paint | File | Actual bytes |
|---|---|---|
| Champagne | gt-champagne.jpg | 60280 |
| Glacier | gt-glacier.jpg | 62057 |
| Garnet | gt-garnet.jpg | 60777 |
| Porcelain | gt-porcelain.jpg | 61283 |
| Graphite | gt-graphite.jpg | 56294 |
| Obsidian | gt-obsidian.jpg | 55736 |
| Juniper | gt-juniper.jpg | 57485 |
| Copper | gt-copper.jpg | 62991 |

### Gallery fallback images

These original WebGL captures show only the fictional concept. They are generated from the shared GLB in the three gallery rooms. Each image is a 1216×756 JPEG under the 150 KB target. Paths are relative to public/assets.

| Image | Availability | Bytes |
|---|---|---|
| posters/study-champagne.jpg | Available | 131875 |
| posters/study-glacier.jpg | Available | 113076 |
| posters/study-garnet.jpg | Available | 101911 |

### Existing fictional Grand Tourer artwork

All five are project-generated OpenAI images exported as WebP. Preserve the generation provenance. They represent no named production vehicle. The 17 Bayline screenshots and workflow PDF remain study references outside public.

| File under public/assets | Use | Actual dimensions | Actual bytes | Budget |
|---|---|---|---|---|
| posters/tourer.webp | Concept hero | 1672×941 | 161732 | 200 KB |
| gallery/hall.webp | Showroom | 832×466 | 48844 | 80 KB |
| gallery/wheel.webp | Finish detail | 832×466 | 51148 | 80 KB |
| gallery/cabin.webp | Interior | 832×466 | 66338 | 80 KB |
| gallery/rear.webp | Light signature | 832×466 | 43316 | 80 KB |

## Model delivery and paint isolation

1. Author in metres, Y up, nose toward +Z. Place the origin at ground level between axles. Match bounds, slot names, wheel centres and axes across detail levels. Preserve separate wheel pivots.
2. Assign distinct glTF material slots or primitives. Keep stable names in both exports and map them to the five keys in studio/vehicles.ts. Never merge unlike materials during compression.
3. **bodyPaint** covers painted panels only. Bake neutral shading, not the original hue. Exclude trim, decals, glass and carbon. Clone the paint material per vehicle instance before changing base colour. Keep clearcoat, roughness and metalness independently calibrated.
4. **glass** separates glazing and lenses from body paint. Preserve tint, normals, transparency and transmission. **wheels** isolates rims from brakes. **tyres** uses separate rubber, tread normals and roughness. **lights** keeps headlamp and taillamp emissive surfaces separate from covers and reflectors.
5. Use sRGB for colour and emissive maps, linear data for normal and packed maps. Prefer self-contained GLBs. Count embedded textures in the model budget and avoid duplicate external downloads. Check both variants under identical lighting and repaint one instance to confirm all other objects remain unchanged.

## Registration and fallback

- Keep raw files and licence receipts outside public. Confirm author, source URL, modification and downloadable web redistribution rights, required credit and trademark permissions before publishing. Carry attribution onto the page as required by the actual licence.
- Register reviewed files in studio/assets.ts or the matching target in studio/vehicles.ts. Each asset needs path, source, attribution and licence. Add verified paint names, colour sources and slot mappings only after inspection.
- The server checks registered paths and nonzero sizes at build time. Rebuild after changes. This check cannot certify model validity or legal rights. Validate GLB decoding, texture links and both detail levels before enabling a scene.
- selectModel prefers optimized geometry or low detail when requested, then the other available variant. With neither, show the matching poster if present and a text status. No poster means text alone. Failed image loads show an accessible unavailable message. Empty media arrays expose no playback controls. The hero, gallery and configurator share the original concept GLB. The real vehicle targets still have no registered models.
- Update tests/assets.spec.ts and this inventory when approved assets arrive. Run npm run build, npm run typecheck and npm test.





## Editorial gallery

The four original gallery WebPs are project-generated concept artwork. A fifth editorial item is the original silent Grand Tourer motion study, rendered from this project's optimized GLB. No licensed photographic shoot or manufacturer production footage is registered. The reference layout is not a media asset.

To add a cleared film, put an optimized H.264 MP4 or VP9 WebM in public/assets/video and a matching WebP, AVIF or JPEG poster in public/assets/posters. Use the driving sequence budget above. In studio/assets.ts, add a unique key, editorial name, accessible description and separate video and poster asset records to films. Each record needs a local path, source, attribution and web licence. Missing files or incomplete records are omitted. Match the warm highlights and dark neutral shadows of the existing series.

The rail loads only stills and posters. If playback fails, the viewer displays the registered motion study poster instead. Opening a film mounts one native player with controls, inline playback and muted audio. Changing study or closing the viewer removes it. Hiding the document or moving the player off-screen pauses playback. Playback resumes only on visitor input.

### Original motion study

The film is a five-second camera orbit around the fictional Grand Tourer. It uses the original optimized exterior, a simple architectural set and warm studio lights authored in `scripts/render-motion.py`. It is not driving footage, a real manufacturer vehicle or a detailed interior. It is intentionally silent and a compact 640×360 concept preview, rather than a production-quality 1080p automotive shoot.

| File | Format | Actual bytes | Source |
|---|---|---:|---|
| video/grand-tourer-motion.mp4 | H.264, yuv420p, 640×360, 5 sec, 24 fps output from 12 fps render | 249055 | Blender original camera render |
| posters/grand-tourer-motion.webp | WebP, 640×360 | 14620 | Denoised first frame |

Reproduce from the repository root using Blender 4.3 or later and FFmpeg:

```bash
blender -b -t 8 --python scripts/render-motion.py -- /tmp/monolith-motion
mkdir -p public/assets/video public/assets/posters
ffmpeg -y -framerate 12 -i /tmp/monolith-motion/frame_%04d.png -vf "nlmeans=s=3:p=5:r=9,hqdn3d=2:1.5:4:3,fps=24,format=yuv420p" -c:v libx264 -crf 21 -preset medium -movflags +faststart -an public/assets/video/grand-tourer-motion.mp4
ffmpeg -y -i /tmp/monolith-motion/frame_0001.png -vf "nlmeans=s=3:p=5:r=9" -frames:v 1 -quality 86 public/assets/posters/grand-tourer-motion.webp
```
