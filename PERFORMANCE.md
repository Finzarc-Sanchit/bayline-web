# MONOLITH production performance audit

Values read from baseline to optimized build. Chrome 159.0.8154.113.

| Mode | Initial JS encoded bytes | Initial JS decoded bytes | Traversal total encoded JS bytes | Unexpected shift sum |
| --- | ---: | ---: | ---: | ---: |
| desktop | 373804 → 375286 | 1312152 → 1315628 | 388345 → 391443 | 0.021 → 0.0294 |
| mobile | 373804 → 350860 | 1312152 → 1247688 | 385545 → 363894 | 0.0734 → 0 |
| reduced | 181224 → 181864 | 583123 → 584803 | 181224 → 181864 | 0.0288 → 0.0265 |
| fallback | 355763 → 206290 | 1257229 → 652743 | 355763 → 206290 | 0 → 0.0265 |

Script totals use Resource Timing for JS files, excluding inline scripts and HTML. Desktop JS grew slightly. Mobile avoids desktop scroll dependencies. The configurator reserves space for deferred controls. Shift sums exclude recent input and have no session windows. Desktop and fallback still show startup movement and need further attribution. No Lighthouse or field scores were collected.

| Visible area | Median draw calls | Median triangles | Browser frame interval p95 (ms) |
| --- | ---: | ---: | ---: |
| desktop top | 57 → 47 | 118072 → 118168 | 33.2 → 33.4 |
| desktop showroom | 123 → 91 | 236298 → 236610 | 33.6 → 33.7 |
| desktop configurator | 84 → 0 | 177136 → 0 | 16.8 → 16.9 |
| desktop performance | 76 → 0 | 176984 → 0 | 16.8 → 16.8 |
| desktop race | 76 → 58 | 176984 → 177488 | 16.9 → 16.8 |
| desktop aerodynamics | 45 → 21 | 63030 → 63126 | 16.8 → 16.9 |
| desktop gallery | 0 → 0 | 0 → 0 | 16.9 → 16.8 |
| desktop collection | 50 → 0 | 59294 → 0 | 16.8 → 16.8 |
| desktop enquiry | 0 → 0 | 0 → 0 | 16.8 → 16.9 |
| desktop footer | 18 → 0 | 58910 → 0 | 16.8 → 16.8 |
| mobile top | 57 → 30 | 118072 → 23980 | 16.8 → 16.9 |
| mobile showroom | 123 → 0 | 236298 → 0 | 16.8 → 16.8 |
| mobile configurator | 18 → 0 | 58910 → 0 | 16.8 → 16.8 |
| mobile performance | 74 → 0 | 176960 → 0 | 16.9 → 16.8 |
| mobile aerodynamics | 42 → 21 | 60194 → 25046 | 16.8 → 16.8 |
| mobile gallery | 49 → 0 | 59282 → 0 | 16.8 → 16.9 |
| mobile collection | 49 → 0 | 59282 → 0 | 16.8 → 16.9 |
| mobile enquiry | 0 → 0 | 0 → 0 | 16.9 → 16.9 |

Samples cover the whole shared canvas, including partially visible neighbors. The probe waited 950 ms after arrival and sampled browser animation frames for 1.25 s per chapter and 1.8 s during the race. Zero draws indicate a retained image or no visible 3D. Median hero frame intervals held at 16.7 ms on both profiles. Desktop hero p95 still exceeded 33 ms. No sustained frame rate gain is established.

React root commits during the race sample fell from 106 to 0 after moving live readouts into GSAP updates. React still handles phase changes. The first desktop wheel event to first scroll event measured 744.2 → 65.9 ms. This single input is sensitive to shader readiness and scheduling and cannot establish typical latency.

At traversal end, live WebGL texture handles changed from 24 to 9 on desktop and 22 to 9 on mobile. Tracked buffer allocations changed from 965,108 to 977,332 bytes on desktop and 846,792 to 397,160 on mobile. The desktop increase includes instancing data. These counters omit render targets' storage costs, driver allocations and other GPU overhead. Total VRAM and GPU execution time were unavailable.

## Reproduction

Run `npm run build`, then `npm run start -- -H 127.0.0.1 -p 3197`. In another terminal run `node scripts/audit.mjs audit-local.json`. Chrome must be installed. Compare with [baseline](audit-before.json) and [optimized run](audit-after.json). Run `npm test -- --workers=2` separately on port 3198.

The optimized capture predates a small replay timer reset fix. The audit measures the first race only. Replay is covered separately by the regression suite.

One unthrottled local run per build in headless Chrome on Intel UHD graphics. Desktop used 1280 × 800 at DPR 1. Mobile used touch emulation at 390 × 844 and DPR 3 on the same computer. These are lab observations. Repeat on physical devices before setting release budgets.

## Assets and rendering

- The hero poster is preloaded. WebGL detection gates the renderer import and model preload. Each visit requests one concept GLB. The desktop asset has 58,908 triangles in 804,204 bytes. The compact export has 23,628 in 342,300 bytes. No licensed manufacturer meshes were available.
- Both GLBs use material parameters without image maps. No additional geometry or texture decoder was introduced. The procedural concrete base is 256 × 256 RGBA8 (256 KiB) and the studio environment is 256 × 128 RGBA32F (512 KiB). Mipmaps and prefiltered reflections add storage. Five WebPs and eleven JPEGs serve as editorial media and posters, including a 161,732-byte 1672 × 941 hero.
- One GSAP ticker drives desktop Lenis with autoRaf disabled and one scissored renderer. Touch scrolling stays native. Scene modules load near the viewport. The desktop showroom prepares shaders before entry when possible. Static scenes skip submissions when the entire visible composition is unchanged. Moving neighbors can still trigger a redraw.
- Compact devices omit mirrored cars. Coarse pointers cap DPR at 1.25. No additional post-processing or dynamic shadow passes were added. Repeated panels use instancing, which can submit extra triangles for grouped objects. Model buffers and lighting are shared. Teardown releases instance buffers, private materials, textures and shared resources after the last user.
- No video clips were available for playback or decode measurements. Source review found a single viewer with muted playback and pause handling when hidden or off screen.
- Reduced motion and simulated WebGL failure loaded no models. The audit opened all seven chapter links through the menu and checked their headings in the viewport in each mode.

## Studio lighting follow-up

[Production capture](audit-studio.json) uses the same script after the material, shadow and architectural updates. Median hero draw calls remained 47 desktop and 30 on emulated mobile. Hero p95 frame intervals measured 33.4 and 16.9 ms respectively. The desktop showroom sample following wheel input continued to submit 91 draws per frame across the shared surface. A separate direct scroll to the showroom at 1280 x 800 left only that viewport marked rendered. The emulated mobile showroom submitted no draws during its settled sample. A three-pass regression test counted 121 live buffers and textures after each traversal. Physical mobile GPU behavior remains unmeasured.

## Static wheel batching follow-up

The optimized and compact concept GLBs share three wheel meshes across four stationary pivots. The new `studio/static-wheels.ts` batches the stationary meshes on scene-local clones, including showroom reflections. Both model exports now use three instanced wheel submissions instead of twelve individual wheel-component submissions per fully visible car (nine fewer). The world transforms, authored geometry and materials are retained. Reflection clones reuse the batches. The rolling footer wheels remain separate.

The tests load both actual GLBs, compare world matrices, check instance counts and bounding volumes, preserve the shared source and confirm idempotence and unsupported/hidden-pivot behavior. These are mesh submission counts, not measured totals for the shared WebGL canvas. Instancing may submit geometry for wheels otherwise individually culled; no higher frame-rate or lower whole-frame draw-call total is claimed until the production audit is repeated on target hardware.

A three-pass repeat traversal on headless Chromium 158 with SwiftShader returned 151 tracked live buffers and textures after each pass. The extra per-instance matrix buffers trade memory for fewer mesh submissions. These counts cannot be compared directly to the older Chrome 159 hardware run. No physical GPU/VRAM benchmark was performed.

The original concept motion study uses a locally hosted, muted, user-opened video. The initial rail loads only its poster. No video request occurs from the gallery before the visitor opens the film. Film failure retains the matching still and a status message. The previous audit did not contain a film; its network totals remain historical.
