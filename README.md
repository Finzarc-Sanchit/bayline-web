# MONOLITH Motor Studio

Run `npm ci` with Node 22 and then `npm run dev`. For verification run `npm run build`, `npm run typecheck`, then `npm test` with Google Chrome installed. Tests start their own production server on port 3198.

## Release and deployment

From the project root with Node 22 and npm, run the following commands. Open http://localhost:3000 after starting the development server. Stop it before running the production checks.

```sh
npm ci
npm run dev
```

```sh
npm run lint
npm run typecheck
npm run build
npm test -- --workers=2
npm start
```

The tests require the Chrome channel and a free port 3198. The layout matrix runs at 1920 x 1080, 1440 x 900, 1366 x 768, 1280 x 720, 768 x 1024, 820 x 1180, 390 x 844 and 844 x 390. Interaction tests use dedicated browser contexts. Repeat the touch checks on physical iOS and Android devices before a public launch.

### Vercel

1. Commit the lockfile, source and all cleared files in `public/assets`, including both Grand Tourer GLBs. Exclude source references, environment files and build output.
2. Import this directory as the Vercel project root. Select Next.js and Node 22.x. Use `npm ci` for installation, `npm run build` for the Webpack production build and the default Next.js output setting.
3. Set `SITE_URL` to the public HTTPS origin including the scheme, without a path. The build falls back to `VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL`, then localhost. Rebuild after a domain change. No credentials, database or booking service are required.
4. Deploy a preview. Verify the canonical URL, Open Graph and Twitter image URLs, favicon, static asset responses and navigation from a direct chapter link. Check the demo pass download, reduced motion and disabled WebGL. Promote only after reviewing the preview and asset rights.

### Architecture and limitations

The App Router page resolves the local asset inventory at build time. Client components register lazy scene factories in `studio/registry.ts`. A shared canvas and GSAP ticker coordinate camera updates, scissor rendering and desktop scrolling. The configuration provider persists vehicle and finish preferences locally. The form only validates in the browser and produces a demonstration SVG. No booking is sent.

The Grand Tourer is the available interactive concept. Porsche, Ferrari and Lamborghini entries are specification profiles pending licensed assets. Comparison cars are illustrative. The airflow has no measured CFD data. There are no manufacturer driving clips. An original silent Grand Tourer motion study is available in the editorial gallery, alongside the social preview and configurator stills. The project-generated editorial images, models and fonts are credited in the footer and [asset register](ASSETS.md).

## Foundation

The App Router page serves a fictional Grand Tourer exhibition with five AI-generated WebP stills and an original airflow illustration without JavaScript. The route loading boundary only appears during pending navigation. The proposed collection uses manufacturer figures and separate asset records. See [the asset register](ASSETS.md) for sources, budgets and availability.

Edit the palette and scale in app/tokens.css. studio/chapters.ts defines stable pane IDs. Keep the heading and a static poster available without WebGL.

## Entry and navigation

components/Preloader.tsx tracks the two Latin font faces, the poster decode and, when enabled, the first 3D frame or its fallback. Progress counts settled tasks, including failures that use fallbacks. There is no minimum wait. Skip, Escape or a 6.5-second timeout release the dialog. Reduced motion removes the wipe and line transition. Direct section links and restored scroll positions bypass the intro.

components/Menu.tsx keeps the header fixed, tracks section boundaries and marks the active link with aria-current. The index uses a native modal dialog with Escape and focus restoration. app/navigation.css defines the header height and matching anchor clearance. Lenis handles wheel smoothing with immediate anchor jumps. The Test Drive link opens the local demonstration form.

## Grand Tourer hero

The hero uses an original exterior study built for this project. Rebuild the self-contained GLB with `node scripts/tourer.mjs` from the repository root. The named production cars remain separate proposals.

- studio/hero.ts loads the registered model, builds the architectural set and generates a procedural lighting environment. The floor reflection uses a mirrored instance sharing the same geometry and materials beneath a translucent surface. It approximates a polished floor without a second render target.
- components/Hero.tsx coordinates the title, lighting, pointer input and showroom approach. The shared ticker handles camera updates. Wheel, touch scrolling and other anchor navigation cancel the approach.
- A static concept still covers loading, reduced motion, unavailable WebGL and failed model requests. Its styling predates the GLB, so the designs differ slightly. The intro never waits for a 3D frame on reduced-motion devices.

## Virtual showroom

Open /#showroom. Studio studies presents the original Grand Tourer in Champagne, Glacier and Garnet. Vehicle profiles uses the same bays to present sourced manufacturer figures. Profile mode hides the concept mesh and identifies the pending real models. The configurator carries the chosen finish or displays the corresponding model availability notice.

- Use the arrows, direct display buttons, horizontal swipes on the stage or keyboard Left, Right, Home and End while focused inside the showroom. Vertical scrolling selects the nearest of three stops on taller displays. Short screens and reduced motion use an unpinned layout with explicit navigation.
- components/Exhibition.tsx shares selection across the gallery and material section. A GSAP timeline eases the position that drives the scene and its light levels. studio/exhibition.ts defines the finishes and camera rail. Bays run along X with centres ten metres apart. Walls end before Z=3 and the camera stays beyond Z=9.
- studio/studio-kit.ts shares the loaded GLB across the three scenes. Each room owns a transform clone. Only the painted surfaces use new materials per study. Final unregister releases shared geometry and materials.
- The three fallback JPEGs are stills of the implemented gallery captured without interface elements. They also preview the selected bodywork in the material section.

## Configurator

Open /#configurator and drag the Grand Tourer to orbit. Use two fingers to pinch or the zoom buttons for 78–168% magnification. Presets change the viewing angle. Reset camera restores the initial three-quarter view at 100%. One wheel design is present, so there is no wheel variant selector.

The vehicle picker also opens the three production profiles with sourced figures. They have no licensed models. No concept measurements are inferred from those profiles.

- studio/finishes.ts defines the exported mesh and material names, paint palette, camera presets and defaults. studio/configurator.ts edits private clones of only the matching paint and front lamp slots. The rest of the GLB is shared with the hero and gallery.
- components/Configuration.tsx stores the choice in React context and persists it locally under monolith.configuration.v1. Gallery choices transfer to the studio. The later illustrative airflow profile follows concept paint and the enquiry section displays the selection. Camera angles are temporary.
- The fallback supports paint selection using matching studio captures. It shows default surface and lighting settings. Reduced motion and unavailable WebGL hide the live camera, surface and lamp controls.

## Performance comparison

Open [Performance](http://localhost:3000/#performance). Uncheck a manufacturer to compare the other two. Model names link to the published figures in `studio/vehicles.ts`. PS and CV both denote metric horsepower. The power rows distinguish engine output from combined system output.

The three production models are unavailable. The track uses colour-coded copies of the studio GT as lane markers only. No specification is attributed to the GT. In `studio/sprint.ts`, speed increases linearly until each published 0–100 time and then stays at 100 km/h. The track integrates that illustrative speed for positioning. Results compare published times directly, including ties. This is neither telemetry nor a prediction of real track performance.

The shared GSAP clock drives the countdown and elapsed time. Without WebGL or the GT model, a lane diagram follows the same clock. Reduced motion bypasses playback and shows results immediately.

## Wind tunnel

Open [Aerodynamics](http://localhost:3000/#aerodynamics). The tunnel shares the configured Grand Tourer, finish and headlight state. Selecting a production vehicle displays its model availability. The curves are drawn specifically for the GT. Future vehicle models need their own paths and material mapping.

`studio/tunnel.ts` samples Catmull–Rom curves into one indexed ribbon mesh. Coarse pointers or narrow scenes use nine paths with 56 segments each. Larger desktop scenes use 17 paths with 112 segments each. The intensity percentage controls the speed and visibility of light moving along the paths. It has no physical units. Cursor movement adjusts the local height of the ribbons. There is no CFD dataset, pressure map or claim about aerodynamic performance. Reduced motion and unavailable WebGL use a static vector profile.

## Vehicle collection

[The collection](http://localhost:3000/#collection) displays the Grand Tourer in a concrete and bronze pavilion. The scene uses the shared GLB, paint and surface configuration. Viewport progress changes the lighting and fades the front lamps in at dusk if the configurator switch is on. Static previews use the matching finish poster. The canopy and wheel description follows `scripts/tourer.mjs`. No power, speed or acceleration figures are assigned to this fictional vehicle.

The three proposed models are listed separately with linked manufacturer figures. Selecting a profile opens its availability and specifications in the configurator. The Grand Tourer finish stays saved across profile changes. A production car needs cleared imagery, registered geometry and verified finish metadata before it can have a comparable interactive display.

## Demonstration test-drive pass

Open [Private drives](http://localhost:3000/#enquiry) and choose Use sample details. The browser validates the fields, creates a local pass preview and offers an SVG download containing only the vehicle, finish and preferred date. The form clears on preview. No booking is made. Contact fields and the optional message are never added to application storage, the download or a network submission. Only the existing vehicle configuration persists locally.

No booking API or database is configured. A live workflow would require confirmed data handling requirements, an approved database, server-side validation and rate limiting before enabling submissions.

## Footer exhibition

On desktop with a fine pointer, drag the Grand Tourer along the illuminated wordmark or tab to its position slider and use the arrow keys, Home or End. The UI supplies a target position to `studio/finale.ts`. The shared renderer eases the car toward that position and rotates the wheels by distance travelled. The model keeps the configured Grand Tourer finish. Navigation, credits and the demo enquiry work independently of the scene.

Narrow screens, coarse pointers and reduced motion use a static vector profile. A missing GLB, failed WebGL initialization or lost context also leaves that profile visible. No separate renderer, animation loop or physics engine is needed.

## Shared renderer

Open [/render-test](http://localhost:3000/render-test) in development. Two independently framed cubes share one fixed transparent canvas. Unmount and remount them, scroll past both, or switch the system motion preference. The unlinked diagnostic route is also present in production with indexing disabled. The hero, showroom, configurator, track, wind tunnel, collection and footer register separate cameras on the same canvas.

- The root Runtime provides a SceneRegistry. Inside a client section, wrap its static poster in SceneViewport with a stable id and module-level load callback. See components/RenderProbe.tsx. Set the viewport height in CSS. Keep UI outside the poster wrapper, above the canvas (z-index 1). Use rectangular panes without overlapping foreground content.
- The loader receives an AbortSignal. Dynamically import the room, fetch only resolved assets, pass the signal to fetch and check cancellation after decoding. Return a synchronous builder. Keep expensive work in workers or small asynchronous steps. Clean up intermediate resources on abort, including those waiting for construction.
- Each Room owns a camera, scene, resize(aspect), update(deltaSeconds, progress) and dispose(). Progress runs from 0 at viewport entry to 1 at exit. Delta is zero on entry and capped at 50 ms. Dispose geometries, textures, materials, targets and listeners you own. Release shared resources only after their last consumer.
- GSAP drives one application ticker. Lenis uses that clock for fine pointers and forwards scroll events to ScrollTrigger. Touch scrolling stays native. No scene should own a renderer, requestAnimationFrame loop or ticker.
- The manager measures all panes first. Visible panes take priority within a half-screen preload margin. At most one load starts and one ready room builds per tick. Off-screen rooms remain resident without drawing until unregistered. The data-scene-state attribute reports loading, ready, built or failed. Only successfully drawn panes receive data-rendered.
- Resolution is capped at 2× desktop, 1.25× coarse pointer and eight million pixels. Sustained slow frames reduce DPR in quarter steps. Recovery requires a longer run of fast frames.
- Posters render on the server and remain available during loading, unsupported WebGL, reduced motion, failed setup and context loss. Three restores GL state before the next draw. Use normal Three-managed resources so they can be re-uploaded.

## Visual system

Use app/tokens.css for global values and app/globals.css for layout and controls.

- Use Archivo at 118% width for the wordmark, regular width for chapter titles and Manrope for copy and labels. Fluid type ranges from 10–13px labels to 38–112px chapter titles at the default root size.
- Keep text within 38 characters per line where practical. Use the 108rem wrapper and 12 columns, dropping to 8 at 960px and 4 at 640px. Use the 4, 8, 16, 24, 32, 48 and 64px spacing steps within chapters.
- Use dark surfaces for imagery and ivory paper for specifications and materials. Inherit ink, muted and accent tokens from each section.
- Use links for navigation and labelled native inputs for selection. Controls have a 44px minimum target height, accent focus rings and immediate hover feedback.
- Reserve 140ms, 320ms and 900ms for feedback, transitions and cinematic sequences. Use ease-out for direct interaction and ease-in-out for scene changes. Reduced motion sets all durations to zero.
- The body paint selector edits the concept finish. The comparison links to manufacturer specifications. The enquiry section collects no personal information.

## Inputs for production

- Record owner, source, permitted use, changes and required credits for each asset. Keep source files outside public.
- Supply approved GLBs in metres with consistent origins and axes, named body paint, glass, trim, wheels and lights. Prepare meshopt exports, texture atlases and lightweight mobile variants. Add matching stills, studio environment lighting and finish samples.
- Provide verified model and trim data with units, measurement conditions and sources. Provide validated airflow data before presenting simulation results.
- Supply approved brand artwork, gallery photography, films, captions, posters and usage rights.
- Confirm enquiry fields, privacy copy, delivery endpoint and success/error handling before collecting contact details.

The local Manrope and Archivo packages include their font licenses. The reference screenshots are study material only.

## Performance audit

See [PERFORMANCE.md](PERFORMANCE.md) for measured production results, limitations and reproduction instructions. Regenerate the compact Grand Tourer with `node scripts/tourer.mjs --low`.
