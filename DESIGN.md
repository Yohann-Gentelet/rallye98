# RALLYE 98

A late-90s rally game with arcade presentation and physics-driven handling about learning to carry speed on unfamiliar roads. A first-time driver should be able to slide the car within a minute. An experienced driver should find time by reading the surface, braking early and controlling the exit.

## Release plan

| Milestone | Build | Review gate |
| --- | --- | --- |
| 1 · Handling | Peugeot 206 WRC, fixed gravel practice road, chase camera, DualSense, basic engine audio and instruments | Drive on a physical pad. Judge turn-in, braking, drift recovery, handbrake and camera before proceeding. |
| 2 · Stages | Seeded point-to-point roads, elevation, jumps, terrain, collision, recovery, timing and visual calls | Drive ten consecutive seeds and check fairness, variety and pacing. |
| 3 · Finland | Complete forest rally, spectator areas, start and finish, gravel effects, Delta, co-driver audio and menus | A self-contained, polished rally demo with two distinct cars. |
| 4 · Replay | Ghosts, records, shareable seeds, garage, championship, more cars and regions | Verify repeatability and long-term variety. |
| 5 · Polish | Trackside replays, weather, time of day, cosmetic damage, soundtrack and optimization | Check performance and readability across conditions. |

The handling test is a repeatable closed course so the same corner can be approached at different speeds. The handling review is complete. Practice remains available from the pause menu. The generated specials have passed stage review. Phase 3 passed its two-car test. Phase 4 is ready for review.

Handling direction: the driving model is moving toward simulation. New surfaces, cars and rival pace are expressed through the tyre and weight-transfer model, without added assists.

## Driving

The driving model is a planar rigid body at 120 Hz, with the tyres and driveline stepped four times per tick. Nothing moves the car except the four contact patches, the slope and the air.

Each wheel has its own rotation. Each tyre is a spring between its rim and its contact patch: the difference between the wheel's surface speed and the ground's speed at the contact stretches it, rolling feeds fresh rubber into the patch and relaxes it, and the stretch is the force on the car. Friction holds the patch until the spring pulls harder than load times friction coefficient allows, then the patch slides and grips a little less. Slip angle, slip ratio, the friction circle, wheelspin, lock-up and the handbrake slide are not computed anywhere: they are what this does. A loose surface shears in series with the tyre, so gravel answers more softly than tarmac.

The engine has a torque curve, a rev limiter, friction that brakes the car on a closed throttle, and inertia that the driven wheels have to turn. Gear ratios come from each car's speed-per-gear table. Torque reaches only the driven wheels: the front pair (FWD), the rear pair (RWD) or both through a centre differential with the car's torque split (AWD). Differentials are open with a limited-slip coupling, and the handbrake frees the centre coupling. The axle couplings are 1.5-way: they clamp under drive torque and are nearly free off the throttle, so engine braking and the brakes are not carried across to the loaded outside wheel, where they would push the nose wide on the way into a corner. Brakes act as torque on the wheels and can lock them. The front axle takes 70% of it unless the car gives its own balance (`brakes`): the rear-drive JDM cars run 63 to 66% front, because no centre coupling carries their front brake torque to the rear wheels, and with 70% a firm pedal overworked the front tyres instead of letting the lightened rear move. An automatic clutch slips below idle speed. The automatic gearbox shifts on engine speed but holds its gear during heavy wheelspin.

Tyres are data in `drive.js`: friction per surface, sensitivity to wet weather, carcass stiffness along and across, relaxation length, load sensitivity, rolling resistance and width. Five are offered: gravel, soft gravel, tarmac dry, tarmac wet and snow studs. The crew fits the one with the most friction for the surface and weather unless the driver chooses. Surfaces are data too: shear stiffness, the share of friction left when sliding, and drag.

Vertical load still comes from the filtered acceleration of the previous tick (no suspension travel), and the car is parked by snapping to rest below walking pace.

Keep automatic shifting for the handling review. Later milestones add manual control, suspension travel, jumps and landings. Collisions should cost time with quick recovery.

Gravel is the baseline. Tarmac has precise high grip, dirt feels looser, snow rewards anticipation, ice needs delicate inputs and grass slows the car. Avoid terminal damage in the early game.

Use a raised, damped chase camera that follows the direction of travel through drifts, looks ahead and keeps a stable horizon. Speed is sold by presentation, never by the physics: the view widens and drops at speed, the car pulls away from the camera under power and runs back towards it under braking, a road-texture shake is indexed by distance travelled so its frequency rises with speed, and wind noise grows with the square of speed. Add close chase and bonnet options. Tune crests and impacts for visibility.

## Controller and presentation

Design for sofa play on a DualSense over USB or Bluetooth, with keyboard fallback. Left stick steers, R2 accelerates, L2 brakes and reverses, Cross pulls the handbrake, hold L1 to recover, Options pauses. Planned extras include Square/Circle for shifting down/up, Triangle to change view, R1 to look back, right stick to look around and D-pad menu navigation. Include adjustable sensitivity and dead zone, disconnect pause, controller prompts and vibration where available. Adaptive triggers are optional.

Aim for 60 fps in a standalone browser game with no build process. Use WebGL, the Gamepad API, Web Audio and local saves. Target 320 × 180 widescreen, with optional 320 × 240 classic framing. Use small nearest-filtered textures, faceted geometry, baked shading, billboard foliage, projected shadows, fog, reduced colour depth and dithering. Keep vertex snapping and affine texture warp subtle enough to read gravel at speed. CRT is an option, on by default: `crt.js` composites the layers into a 1280 × 180 signal and draws it through an energy-conserving beam, grille and halation model.

Give each model a strong silhouette at roughly 800–1,500 triangles. Prioritize wheel arches, lights, rear view, spoilers, scoops, rally wheels, mud flaps, glass and roll cage. Use original period liveries with fictional sponsors. Later add dirt, exhaust flashes and cosmetic damage.

Use bold italic lettering, navy, bright yellow, red and checkered flags in a late-90s motorsport broadcast style. Menus and HUD are drawn as hard pixels on a layer that always takes the scene's own grid: 640 × 360 in the menus and on the start line, 320 × 180 on a stage, in replays and on the results. `pixels.js` holds a 5 × 7 bitmap face (doubled and slanted for headlines), a 3 × 5 face for small print on the stage grid, and unsmoothed fills and lines. Layout stays in 960 × 540 units, with `lowres` marking the places that need more room on the coarse grid. The telemetry overlay keeps the finer grid. Show speed, gear, RPM, stage time, split, progress and calls without obscuring the road. A rotating garage car anchors the main menu. Layer engine pitch and load, transmission, turbo, gravel, sliding, wind, suspension, spectators and compressed radio calls. Use original breakbeat, jungle and electronic rock for menus and replays, optional on stages.

## Phase 2 implementation

A fresh seed generates a Finnish gravel special. The generator shuffles technical sequences, fast bends, a chicane, one or two switchbacks, two jump approaches and a narrow timber bridge. Curvature eases in and out of each arc. Samples are two horizontal metres apart. The route advances along one world axis to rule out crossings, and checks also cover the space between neighbouring road sections, grade, radius, braking distance and clear landings. Scenery uses a separate random stream.

The stage adds slopes and banking to the existing tyre model. The car leaves a convex jump when gravity can no longer keep it on the road. It follows a ballistic path with no tyre grip until touchdown. Body compression and a short sound mark the landing. Roadside tree and rock impacts use a rounded hull, and so do the trunks, poles and walls `landscape()` records as it builds the scenery, so collision matches what is drawn. Bridge rails, dry-stone parapets and snowbanks limit lateral travel; snowbanks absorb the closing speed without a rebound. Breakable pieces (`debris.js`) are rigid bodies of boxes with a mass and a breaking strength in N·s. The car's hull exchanges an impulse with a piece: the normal part from the closing speed and the reduced mass, a friction part along the flank. If it stays under the strength the piece holds as an obstacle; otherwise it comes loose with that impulse at the bumper's height, and the car loses the same momentum. Loose pieces fall under gravity with quadratic air drag, meet the ground at their corners with restitution and Coulomb friction, and sleep once still. Recovery sets the car back and adds four seconds.

A three-second countdown precedes the timed run. Three cumulative splits and a finish time use interpolated crossings. Retries preserve the seed and fastest completed splits in memory. Visual calls use measured curvature, direction and distance, with more warning at higher speeds. Persistent records and ghosts remain in later phases.

## Phase 3 implementation

Start on the grid with the Delta selected. The higher-resolution inspection mode offers front, side and rear angles. Throttle returns to the 320 × 180 chase camera for the countdown. Both cars keep separate best splits for the current seed. The Delta uses the supplied Martini references for its shape, graphics, lighting and wheels. Its five-speed box, deeper engine note, 43/57 drive split and higher rotational inertia distinguish it from the 206. Crowds watch from the start, finish and jump areas. Rear wheels kick up gravel, dust and clumps of grass.

The co-driver reads the stage generator’s sorted notes. Normal and Early allow 3.6 or 4.7 seconds at current speed plus braking distance, with a 75 m minimum. Linked calls can omit distances. Pausing interrupts the current note, which can be called again if it is still ahead. Restart resets the sequence. A single Web Audio channel plays English calls through a headset-microphone chain (245 Hz to 5.2 kHz, a presence lift near 2.7 kHz, soft peak limiting, compression) with a temporarily quieter engine. The voice is the Kokoro neural model's British `bm_george`, rendered once by `tools/voice.py` and bundled in `voice.js` as 12 kHz mu-law clips at one common loudness, so the game stays offline and needs no speech engine. A corner and its plus or minus are one recorded phrase. Each phrase has two takes: one that ends a call, falling to a full stop, and one spoken in front of a comma, which holds its pitch up and runs on. The generator brings the model's phoneme durations out of the ONNX graph and uses them to cut the second take at the comma. `phrasing` in `codriver.js` picks the takes and sets the timing for both playback and the stage test. Rebuilding needs Python 3.10 or later with `kokoro-onnx` and `onnx`, and the two model files named at the top of the script.

For review, compare corner exits in both cars on the same seed. Check whether a tightening bend or a fast approach to a jump leaves enough time to react, and whether the voice stays clear at high RPM.

## Phase 4 implementation

A rally location is data: surface friction, route flavour, names, sky, fog and palette. Friction multiplies each tyre's capacity, so traction, braking and cornering change together. The co-driver and pace cards scale their braking allowance by the same value. Sweden and Kenya repaint the road, ground, tree, verge and flag tiles over a copy of the Finnish atlas. Sweden adds ploughed banks. Kenya swaps pines for sparse acacias, drops the farms and stretches the straights. Corner geometry was tightened when pace notes moved to steering-wheel grades, so every seed now builds a different road from Phase 3.

Records are keyed by rally, seed and car. A run records position and heading at 10 Hz from GO. The best run's tape is stored as base64 float32 and replayed with interpolation as a stippled car without a shadow. Options, favourites, recent stages and the season live under the same local storage key.

The front end has a main menu, garage, time trial list, seed entry, championship table and options, all drawn over the car on the start line. The season fixes each stage's rival times when the stage is first loaded, from a friction-limited speed profile of that road. A careful, never-sliding reference driver finishes behind the field. Its pace needs review on a pad.

Cars belong to a class, `RALLY` or `JDM` (`class` in `drive.js`; none means rally). The JDM class is five road cars for the touge, built by `jdm.js` from lofted cross-sections, painted white so that every factory colour is a livery repaint. The RX-7 FD, Supra Mk4, Silvia S15 and Skyline GT-R R34 share the curved coupe profile and painting helpers in `shell.js`. The FD adds a separate mesh for raised headlights at night in `rx7.js`. The Supra has fixed projectors, side scoops and a curved hoop wing in `supra.js`. The three-door Trueno in `ae86.js` uses angular sections, stepped bumpers, two-tone paint and rectangular pop-ups that rise at night. The Spec-R Aero in `silvia.js` has swept projector lamps, extended sills and a three-post wing with a triangular stop light. The V-Spec II in `skyline.js` has flared shoulders, a NACA duct, a two-piece wing and four circular tail lights. The Daily Special only draws rally cars. The texture atlas is sixteen tiles by sixteen (4096 px square); the JDM cars take tiles 128 to 177.

The Impreza WRC '97 follows the supplied photos of the works car: blue with yellow crescents, gold six-spoke wheels and a full-width wing on end plates. Crew names are invented. It is built from one table of cross-sections. Columns along the length, including the samples round each wheel opening, share vertices between the flank, glass and top, so there are no seams to open when vertices snap. Its livery is projected: four side tiles map length and height, two top tiles map width and length, with lettering mirrored on the left flank. The atlas is now eight tiles by sixteen. Its handling differs only through physical data: mass, wheelbase, track, centre-of-mass height, weight distribution, yaw inertia, torque split and gearing.

Not in this pass: the Lancer, Celica and 205 T16, and the Italy, Wales and Corsica locations. Tarmac needs its own road and scenery art.

## Phase 5 implementation

Weather is chosen from the seed on its own random stream, weighted per location. A condition is data: a friction multiplier, a light tint, a fog range, an optional grey veil, precipitation and whether headlamps are on. The renderer applies the tint and fog as uniforms. Headlamps are lit per pixel: a wide dipped flood and a long driving-lamp pencil from the nose, cut off above lamp height, falling off with distance, and brighter on faces turned to the car. They never light the car's own body. At night the tail lamps glow and the headlamp lenses on the nose are drawn unlit. Rain and snow fall through a box that wraps around the camera.

Dirt and dents are uniforms on the car's draw call. Dirt mixes the location's dust colour in from the sills through the dither pattern. Dents displace vertices near the nose, tail or flanks by a stable per-vertex amount, so the lit brake lenses stay aligned. Collisions record which end was hit from the contact normal. Nothing feeds back into the physics.

A replay follows the same 10 Hz tape as the ghost. Speed, slide angle, steering lock, gear and engine speed are reconstructed from it each tick. Cameras are chosen from distance along the stage. Standing cameras sit at the road edge on the outside of a bend to keep trees out of the sight line.

The soundtrack is pattern data played by a look-ahead scheduler into synthesised drums, bass, stabs and a driven riff. A livery is a colour transform applied to the car's atlas tiles in place and to its untextured panels, so no extra atlas space is used.

Liveries are recolours, not new artwork.

## Full garage and calendar

Italy, Wales, France and Corsica are described by a `look`: tarmac or loose road, ground colours, tree kinds (pine, cypress, umbrella pine), verge, flag and farmhouse wall. Tarmac has 28 to 32% more tyre friction than gravel and almost no dust. Wales is 0.45 m narrower each side and its forecast is mostly cloud and rain. The selection screen offers four fixed seeds per rally beside the fresh special. Corsica adds its own options: taller `relief`, dense `maquis` scrub billboards, granite `boulders`, dry-stone `parapet`s standing at the recovery limit, solid to the car, laricio pines and holm oaks, and a panorama of granite ridges parting onto the sea.

The Lancer Evo VI, Celica GT-Four and 205 T16 share one builder in `shell.js`: a table of cross-sections lofted into the body, with wheel openings, flares, caps and projected livery tiles. Each car adds its own wing, intakes and paint. The Evo VI in `lancer.js` takes its white vented bonnet, door stripes and two-stage wing from Mitsubishi’s [1999 Group A car](https://www.mitsubishi-motors.com/en/brand/motorsports/wrc/1999/). It keeps the game’s number 7 and has separate brake light lenses. The Celica’s livery follows the period works car from memory. Crew names are invented.

## Scenery by location

`scenery.js` gives each location things of its own, listed in `sceneryPlans` and painted on atlas tiles 120 to 127, the last row of the sheet. `buildTerrain()` calls the kit at four points: for every forest tree, before the ground is laid, for every ground cell, and at the end. The kit draws from a random stream of its own, so existing trees and solids keep their places.

- Two more kinds of tree grow in stands: birch and aspen in Finland, frosted birch and snow-laden spruce in Sweden, baobab and dead thorn in Kenya, olive and chestnut in Italy, autumn oak and golden larch in Wales, beech and poplar in France, umbrella pine and olive in Corsica.
- Undergrowth stands on the open ground and on the bank past the treeline: lupins, reeds, aloes, oleander, poppies, gorse, heather, lavender, broom, prickly pear, asphodel.
- The open ground is divided into parcels: barley, rapeseed, ploughed sienna earth, vines, lavender, heather, bracken, red earth. Fields clear the forest, and hay bales lie on stubble.
- Lakes fill the hollows of the hills, 0.9 m under a level road and never above it. Sweden's are frozen, Kenya's are waterholes.
- Herds graze in the open: elk, reindeer, giraffe, zebra, elephant, antelope, sheep, cattle, goats, pigs.
- Along the road: telephone poles and wires, split-rail fences that break (Finland, Sweden), plough stakes on the snowbanks, timber stacks, dry-stone walls (Wales, Italy), steel barriers on the outside of tight bends (France, Italy), kilometre stones. Walls and barriers are solid, like Corsica's parapets.
- Landmarks stand back from the road in a clearing: a hill village with a campanile (Italy), a village and spire (France), a chapel (Wales), a village and a Genoese watchtower (Corsica), round thatched huts (Kenya). Swedish farms are falu red under snow.

## Stage design

Each new run gets a seed. Retry keeps the same route. Allow sharing, favourites, personal ghosts and a date-seeded daily special. Aim for 2–5 minutes per special. Quick Rally starts in seconds. Time Trial repeats a seed. Championship accumulates times across rallies against fictional rivals.

Compose roads from straights, sweeps, S-bends, hairpins, tightening corners, chicanes, crests, jumps, bridges, narrows and switchbacks. Vary radius, elevation, width, banking and scenery. Alternate technical passages with fast stretches. Roads are real forest-road widths, about 6.3 m of gravel on a median stretch, from 4.3 m tracks to 8.6 m open sections, plus a 0.72 m shoulder each side. Width changes every few hundred metres, as a road changes class, and leans narrow through twisty passages and wider on fast ones. Tight hairpins are worn wider, and the edges wander a little. The grass verge out to the treeline varies from 3.9 m to 6.5 m and is wider where the road is open. Recovery, roadside rocks and trees, boards, walls and crowds are placed from the local edge and treeline. Start and finish aprons keep a wide 10.2 m road, and bridges are single-lane, 5.9 m between the rails. For example, open in farmland, crest into a long left, descend to a hairpin, thread three forest turns, cross a bridge, climb two switchbacks and jump into a flat-out finish.

Reject intersections, excessive gradients, unsafe landings, blocked roads and turns without braking room. Derive calls from the final geometry, numbered 1 (tight) through 6 (fast). The number is how far the steering wheel turns on the driven line, as in the steering-zone tools crews use on recce: under 14° of wheel is a 6, then 43°, 72°, 103° and 134° bound the 5, 4, 3 and 2, and anything more is a 1. The wheel angle is the kinematic front-wheel angle for a 2.5 m wheelbase through a 12:1 rally rack, read off a computed driving line: the smoothest path inside the gravel, keeping the car's half width and a margin off each edge. A kink needs almost no lock, a long arc of the same radius needs its full amount, and a tightening corner is graded on its tighter half. A call reads direction and grade, or "hairpin" (a 1 turning past 115°) or "square" (a 1 to 3 through roughly a right angle); then minus or plus for the hard or easy quarter of the grade's wheel range; short or long against the usual time spent turning hard at that grade; "tightens" and the exit grade when the second half needs a lower number; and "don't cut" when a rock or tree sits within 1.7 m of the inside edge near the apex. Anything starting within 30 m of the previous corner's end is read in the same breath after "into". Switchbacks have a 5 to 6.5 m apex and grade as 1s; technical sections swing across the line of travel for 60° to 120° squares; slight kinks on the straights give the near-flat 6s. Verges, banks and roadside objects stop at the room each side of the road has, on the inside of a hairpin or beside another arm of the road. Combine direction, severity, distance, crests, jumps and cautions. Schedule icons and speech according to speed and upcoming sequences.

## Garage and locations

Start with the agile Peugeot 206 WRC and the planted, punchy Lancia Delta HF Integrale Evoluzione. Later candidates are the balanced Subaru Impreza WRC '97, aggressive Mitsubishi Lancer Evo VI, stable Toyota Celica GT-Four and explosive Peugeot 205 T16.

Start in Finland with fast gravel, pines, lakes, timber buildings and jumps. Expand to Italian mountain tarmac, wet Welsh woods, Swedish snowbanks, dusty Kenyan savannah and Corsican coastal switchbacks. Give each a distinct palette. Add event details such as tape, marshals, spectators, photographers, flags, timing gates, power lines, fences and parked cars.
