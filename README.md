# RALLYE 98 · Finland, Sweden and Kenya

Open **index.html** in Chrome. Keep the JavaScript files beside it. The game runs locally with no downloads, installation or server. The original project in the parent folder is separate.

Connect a DualSense over USB or Bluetooth, click inside the game to focus it and enable sound, then tap Cross. The start prompt changes to **R2**. Press Options to see the connection status and live inputs. If the pad doesn't appear, focus the window, press a face button and try USB. Standard pads work automatically. For separate USB devices, see [Wheels, pedals and shifters](#wheels-pedals-and-shifters).

**Mouse** works throughout the menus. Click a row to open it, use the arrows or scroll over a setting to change it, and click the gold prompts to drive or go back. In the garage, drag the car to look around. Click the top or bottom of a digit to change a seed or room code. On the grid, **Start** begins the countdown. During a run, click the pause icon beside the timer.

| Action | DualSense | Keyboard |
| --- | --- | --- |
| Menus: move, select, back | D-pad, Cross, Circle | Arrows, Enter, Backspace |
| Switch between the three cars on the grid | D-pad left / right | Left / right arrows |
| Change rally on the grid (Quick Rally) | D-pad up / down | Up / down arrows |
| Back to the main menu from the grid or results | Circle | Backspace |
| Share the stage link from the grid or results | Create | L |
| Save or remove a favourite at the finish or in Time Trial | Square | F |
| Cycle front, side and rear grid views | Triangle | C |
| Cycle chase, close chase and roof cameras while driving | Triangle | C |
| Co-driver timing or mute | Options → Co-driver | Esc → Co-driver |
| Steer | Left stick | A / D or left / right |
| Start the three-second countdown / accelerate | R2 | W or up |
| New special at the start or finish | L1 | N |
| Retry at the finish | Cross | T or Enter |
| Brake, then hold to reverse | L2 | S or down |
| Handbrake | Cross | Space |
| Change up / down (Gearbox SEQUENTIAL in Controls) | Pull right stick back / push it forward | E / Q |
| Recover on road | Hold Square for 0.5 s | Hold R for 0.5 s |
| Pause / resume | Options | Esc |
| Select / adjust in pause menu | D-pad and Cross | Arrow keys and Enter |
| Retry the same road mid-stage | Options → Retry special | T |
| Generate another road mid-stage | Options → New special | Esc → New special |
| Original handling test | Options → Practice loop | Esc → Practice loop |

**Options** shows live steering, throttle, brake and handbrake input even while paused. Use D-pad up/down to select a row and left/right to adjust it. Default sensitivity is 100% and the stick dead zone is 9%. **Countersteer assist** (on by default, under Tyres and assists) moves the centre of the steering in a slide: once the rear tyres let go, the front wheels at rest point down the road just ahead, and the stick steers either side of that with full lock still at full stick. With the rear gripping the centre is straight ahead. **Steering lock** (BY SPEED by default) shortens the lock as the car goes faster: full stick puts the front tyres a little past the angle at which they grip best, measured from where the front of the car is heading, so there is still room for opposite lock in a slide. Below walking pace it is the full 30 degrees. FULL gives full lock at any speed, which at speed scrubs the front tyres and makes the car plough on, braking or not. **Vibration** (on by default) rumbles the pad on wall and obstacle hits, on jump landings and while the car slides; each scales with impact speed, touchdown force or slip angle. The front tyres buzz through the pad as they scrub wide or spin, and judder while the brakes hold them locked. Chrome needs the pad to support dual-rumble. **Shift light** (on by default) turns the DualSense lightbar into a rev light while driving: green, yellow from 5,600 rpm, red from 6,800 rpm where the rev counter turns red. Chrome reaches the lightbar through WebHID, so it needs your permission once: after the pad is detected (press a button first), click the game background and pick the controller in Chrome's device picker. Options → Controls shows CLICK SCREEN until it is allowed, then ON. Chrome remembers the choice. **CRT screen** (on by default) shows the picture through a simulated late-90s aperture-grille television: scanlines whose beam widens with brightness, phosphor stripes, soft horizontal detail, glow in the glass and a curved faceplate. Scanlines fade out when the game is shown too small to resolve them. These settings are saved in the browser. Losing focus during a drive or disconnecting the controller pauses the game.

## Wheels, pedals and shifters

Open **Options → Controls → Wheel setup** from the main menu or **Esc → Controls → Wheel setup** during a drive. Click a binding or highlight it and press Enter. Choose an input source before binding anything. Each source saves its own assignments in this browser.

- **Browser** reads axes and buttons exposed by the browser, including nonstandard controllers. Focus the game and press a button. Some browsers omit pedals and other USB devices. The [browser haptics API](https://developer.mozilla.org/en-US/docs/Web/API/GamepadHapticActuator/playEffect) provides rumble only.
- **Local SDL** reads the rig through the optional helper below. Choose this for steering torque or devices missing in the browser. While bindings are active it takes over from the standard gamepad mapping. Keyboard controls remain available.
- **Off** disables wheel bindings and preserves them for later.

### Local SDL and force feedback

**On the website**, select **FFB setup** at the top right of the main menu. You can also use **Wheel setup → Force feedback and tuning → Install or pair FFB helper**. Install your wheel driver first, download the ZIP for your rig and extract the whole folder.

| Platform | Download and launch |
| --- | --- |
| Windows x64 | [Windows helper](./rallye98-ffb-windows-x64.zip) · Use **Extract All** and double-click **Start Windows.cmd**. Python and SDL are included. |
| macOS | [Mac / Linux helper](./rallye98-ffb.zip) · Install Python 3.9+ and open **Start Mac.command**. |
| Linux | [Mac / Linux helper](./rallye98-ffb.zip) · Use Python 3.9+ with venv and run `python3 start.py` in the extracted folder. |

Mac and Linux need internet access on first launch to install dependencies into a private folder. Keep the helper window open while playing. In **FFB setup**, enter the six digits shown in that window, click **Connect** and wait for the device scan. **Wheel setup** opens automatically when pairing succeeds. If Chrome asks for [local or loopback access](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access), allow it for the game. Pairing selects **Local SDL**. You still arm steering torque separately.

The helper listens on 127.0.0.1 only. Website pairing accepts the project's GitHub Pages and Render origins. Re-enter the code after refreshing the page. Restart the helper for a fresh code or after five incorrect attempts. Press Ctrl+C to stop it. To uninstall, delete the extracted folder.

**Running from source** is optional. From the game folder, run the following with Node and Python 3.9 or newer. On Windows, `py` can replace `python`.

```sh
python -m pip install -r tools/requirements-wheel.txt
python tools/wheel.py
```

In another terminal run `node server.js 9898 127.0.0.1`. Open [the local game](http://localhost:9898), select **Local SDL** and check for **Connected**. Keep both terminals open. The helper accepts one game tab from localhost or 127.0.0.1 on port 9898. Use Ctrl+C to stop each process.

### Calibration

1. Centre the rim, release the pedals and put the shifter in neutral. Highlight **Steering**, press Enter, turn right to the desired lock, turn to the left lock, then centre it. The wheel uses its full calibrated range at every speed, with zero steering dead zone and no countersteer assist. Your stick settings are preserved and apply again when you switch back.
2. Select each pedal and the handbrake in turn. Press Enter, move through the full stroke and release. This learns the resting point, range and direction, including inverted or combined axes. A switch handbrake can use a button. Check the live meters at rest and at full travel. Adjust the pedal dead zone under **Force feedback and tuning**. Click **Cancel** or press Esc to cancel. Click the × beside a binding or press Delete to clear it.
3. For an SHH or similar shifter, bind **Shift up** and **Shift down** in sequential mode. In H mode, open **Gearbox and H-pattern** and bind each gate from neutral. The game remembers both sets. Match **Gearbox** to the physical mode. In H-pattern, no gate means neutral, reverse uses the accelerator, and unavailable gears stay neutral. The clutch pedal progressively disconnects drive. Automatic clutch assistance still prevents stalling.
4. With the base set to low torque, confirm the **Steering** row points to the wheelbase. Open **Force feedback and tuning** and press Enter on **Force feedback**. The helper requests a [constant-force effect on that joystick](https://wiki.libsdl.org/SDL2/SDL_HapticOpenFromJoystick). **No constant force** means the driver or SDL could not provide it. Input can still work.

Force feedback starts off each session. Gain defaults to 5% and is capped at 30% of full command. Check at low speed that the wheel resists turning into a corner. If it pulls further into the turn, pause immediately, invert **Force direction** and re-arm. Torque follows the front tyres' lateral forces and fades as they slide or lock. It stops during pause, countdown and replay. Losing focus or a mapped device disarms it. Each effect expires after 100 ms without renewal. Driver support and direction need checking on the actual rig.

In **Force feedback and tuning**, **Slide vibration** adds a fine buzz as the tyres scrub. **Lockup judder** adds a slower, stronger pulse when braking locks a wheel. Rear-wheel slides and handbrake lockups give a lighter cue. Both settings start at 50% of their effect strength. Set either to 0% to mute it. **Force gain** limits the combined steering torque and vibration.

## Eight rallies, eleven cars in two classes

**Quick Rally** now opens a selection screen. D-pad up/down picks the rally, left/right picks the stage, Cross drives. Each rally has four classic stages that are the same for everybody and keep their own records and ghosts, plus **Fresh Special**, which generates a new road each time. On the grid, D-pad up/down still changes the rally for a fresh special.

| Rally | Surface | Tyre friction vs Finnish gravel | Character |
| --- | --- | --- | --- |
| Finland | Gravel | 100% | Fast forest roads, jumps |
| Sweden | Snow | 62% | Long slides between snowbanks |
| Kenya | Dirt | 90% | Long, dusty straights |
| Italy | Tarmac | 130% | Technical, cypress and stone farms |
| Wales | Mud | 80% | Narrow, wet forest, usually overcast or raining |
| France | Tarmac | 128% | Alpine passes, longer flowing sections |
| Corsica | Tarmac | 132% | Tight and twisty, short straights |
| Japan | Tarmac | 130% | Touge: a narrow pass run downhill, stacked hairpins between guardrails, usually at night or dusk |

The championship now runs all eight rallies, sixteen specials in total.

**Japan** is a touge. The road falls about 4.5% on average, so braking distances are longer than the same corner on the flat. Steel guardrails line most of the pass and are solid. Each stage alternates two settings: forest, and mountainside, where a rock wall stands on the uphill side and the ground falls away behind an unbroken guardrail on the other. The wall changes sides at the switchbacks. Cedar forest with red maples, and a koto-style tune. Use `&rally=jpn` in a link.

| Car | Layout | What the numbers do |
| --- | --- | --- |
| Peugeot 206 WRC | 1,230 kg, 50/50 | Short and light on its feet |
| Lancia Delta Evo | 1,290 kg, 43/57 | More yaw inertia, rear-biased drive |
| Subaru Impreza WRC | 1,230 kg, 50/50 | Lowest centre of mass, long wheelbase |
| Mitsubishi Evo VI | 1,260 kg, 50/50 | Nose-heavy, short gearing, strong traction |
| Toyota Celica GT-4 | 1,340 kg, 50/50 | Heaviest, slowest to rotate, highest top speed |
| Peugeot 205 T16 | 960 kg, 34/66 | Mid-engined, rear-heavy, far more power than grip |

**JDM class.** Five road cars for drifting the Japanese touge. They are the same simulation with different data: the engine turns the rear wheels only (the Skyline sends a quarter of its torque forward), there is no anti-lag, the gearing is taller and the tracks narrower. A slide starts when the rear tyres give up under power, on a lift, on the brake pedal held into the corner, or on the handbrake. The rear-drive cars carry more rear brake than the rally cars (63 to 66% front against 70%), so the pedal keeps turning the car in as you press harder. In the **Garage** the Class row switches between Rally and JDM and the Car row stays within the class; on the start line left/right runs through all eleven. Each has three or four factory colours.

| Car | Layout | What the numbers do |
| --- | --- | --- |
| Mazda RX-7 FD | 1,280 kg, RWD | 50/50 weight and little yaw inertia: turns in at once, snaps as fast |
| Toyota Supra Mk4 | 1,510 kg, RWD | Heavy and long, big laggy turbo, then all the torque at once |
| Toyota AE86 Trueno | 940 kg, RWD | No turbo and little power: carry the slide in on weight and speed |
| Nissan Silvia S15 | 1,240 kg, RWD | Nose-heavy with a long wheelbase: builds and holds angle steadily |
| Nissan Skyline GT-R | 1,560 kg, 25/75 | Heaviest car, rear-biased four-wheel drive, most traction |

**Turbo and anti-lag.** Every rally car is turbocharged with anti-lag (the JDM cars have none, and the AE86 has no turbo at all): boost lags the throttle, then surges, and the engine makes about half its torque off boost. Off the throttle, and on the start line, anti-lag burns fuel in the exhaust to keep the turbine spinning, with bangs to match; it also weakens engine braking. You hear the compressor whistle, the intake rush, wastegate flutter on a lift and a pop on full-throttle gear changes. A boost gauge sits under the gear, red while anti-lag fires.

**Tyres and drivetrain.** The wheels really spin: each tyre is a spring between rim and contact patch, the engine turns only the driven wheels through the gearbox and differentials, and the brakes can lock a wheel. Flooring the throttle in a low gear spins the driven tyres and costs them their cornering grip, and standing on the brake mid-corner locks the fronts, so feed both pedals. On the start line, □ (or F) opens **Tyres and assists**, which is also in the Garage and in the pause and Options menus. Tyres: gravel, soft gravel, tarmac dry, tarmac wet or snow studs; left alone, the crew fits the best one for the surface and weather. They can only be changed before the start. **Traction control** (OFF by default) compares each driven wheel with the road under it and cuts engine torque when one spins: FULL as soon as the tyre lets go, SPORT only on heavy wheelspin, so the car can still be steered on the throttle. **Anti-lock brakes** (OFF by default) let pressure out of a brake whose wheel is about to lock, so the front wheels keep steering under a hard pedal; on tarmac the car stops shorter, on loose surfaces slightly longer, and the handbrake still locks the rear wheels. TC and ABS lamps light beside the speed while either is working. Countersteer assist is on the same page. Which wheels are driven belongs to the car and cannot be changed: a four-wheel-drive car stays four-wheel drive. Links accept `&tyre=gravel|mud|tarmac|wet|snow`.

**Tyre flex.** The outside tyres flatten as you corner. More load or lower pressure lengthens the contact patch and changes how quickly the tyre responds. Press `G` to see **FLEX** in millimetres of compression at each wheel. Press `K` to export the last 30 seconds, including sideways and forward flex.

Every car differs only through physical data: mass, yaw inertia, centre-of-mass height, weight distribution, wheelbase, track, torque split, power and gearing. Use `?car=lancer`, `?car=celica`, `?car=t16`, or a JDM car (`rx7`, `supra`, `ae86`, `silvia`, `skyline`) in a link, and `&rally=ita`, `wal`, `fra` or `cor`.

## Multiplayer

Up to four players drive the same stage at once, each on their own machine, starting together on one countdown. It needs the small server in this folder (Node, no packages):

```bash
node server.js
```

It prints the address to open, for this machine and for others on the same network (port 9898; `node server.js 8000` changes it, and `node server.js 9898 127.0.0.1` keeps it to this machine). Everybody opens that address instead of `index.html`. To play over the internet, put the server somewhere your friends can reach.

**Over the internet.** The same `server.js` runs on any host that runs Node: it takes its port from the `PORT` variable the host sets, and `render.yaml` describes it for Render's free plan. Its address goes in `netHome` at the top of `net.js` (as `wss://…/mp`; it is set to the server on Render that `render.yaml` deploys from this repository), and a copy of the game with no server of its own, such as the GitHub Pages site or `index.html` opened from disk, connects there instead. A free host puts an idle server to sleep, so the first connection of the day can take up to a minute: the menu says it is waking the server and keeps trying.

**Main menu → Multiplayer.** *Host a race* opens a room and shows its four-digit code; *Join a race* takes a friend's code; *Driver* sets the three characters shown above your car. In the lobby, Create or L copies an invitation link (`?join=1234`) that opens the game straight into the room. The host chooses the mode, the rally and the stage (a classic stage, or a fresh special: Triangle or N rolls another road). Everybody chooses their own car with D-pad left/right, and their tyres and tune come from their own Garage. Guests press Cross when ready, the host presses Cross to start: if somebody is not ready, a second press starts anyway.

| Mode | Start | Other cars |
| --- | --- | --- |
| **Time attack** | Everybody on the start line, in the same spot | Ghosts. Nothing touches, so the time is yours alone, and it counts as a personal record |
| **Tandem** | In line, eight metres apart, leader in front. The lead passes to the next player each run | Solid. Contact is worked out from both cars' mass, yaw inertia and speed at the point they touch. No record is set |

During a stage the others' names float above their cars, the running order with gaps in metres is on the left, and red dots mark them on the map. In tandem the other cars raise dust and knock the roadside signs down. A car just put back on the road (hold Square) passes through the others until it is clear of them. A multiplayer stage cannot stop for one player: Options still opens the pause menu, but the car coasts. At the finish the board shows everybody's time as they come in; Cross returns to the lobby for the next run.

Each player simulates only their own car and reports it 30 times a second; the other cars are carried forward from their last report to the present, so on a slow connection they may shift a little when a new report arrives. A car of the same model as yours is drawn in your paint. The other cars are silent.

## Phase 5: polish

- **Replays**: at the finish, R1 or V replays the run. Each 150 m of road is one sequence: a chase, nose or helicopter shot, then a camera standing on the outside of the road that pans with the car. Triangle or C changes the camera, Cross or Enter returns to the results. Dust, steering lock, engine note and brake lights are derived from the recorded path.
- **Weather and time of day** come from the seed, so a shared road has shared conditions: clear, overcast, dusk, fog, rain, snowfall in Sweden, or night with headlamps. The condition shows beside the rally name. Rain lowers tyre friction to 86% of the dry surface and snowfall to 93%. Add `&weather=night` (or `rain`, `fog`, `dusk`, `overcast`, `snow`, `clear`) to a link to preview one. A previewed condition shares records with the seed's own weather.
- **Car damage** is on by default. Switch it off under **Options → Tyres and assists → Car damage** or from the pause menu to repair your car immediately and prevent dents, broken lights and mechanical damage. The browser remembers your choice. Collisions still slow you down, dirt still builds up and recovery still costs four seconds.
- With damage on, light scrapes can dent the body without changing handling. Hard hits near the engine cut power, especially at the front for most cars and behind the seats for the 205 T16. A bent wheel pulls the car off line, adds drag and loses grip. The diagram beside the tachometer shows damaged parts in yellow and severe damage in red. Recovery keeps the damage until you retry the stage.
- **Soundtrack**: ambient drum and bass. The menus rotate through four tunes, three of them lusher (both pads at once under wine glasses, a softer break, the acid line kept low), and each rally has one of its own. The garage and workshop rotate through three jazz-fusion pieces in the manner of a late-90s car showroom (electric piano, plucked bass, vibraphone, a wind-synth lead and brass): each plays through, then hands over to the next, and each visit starts the next one. Each rally has its own ambient drum and bass tune, heard while choosing a rally, on the start line, at the results and in replays. Each rally has its own key, tempo, break and lead instrument (vibraphone in Finland; glockenspiel, wine glasses and sleigh bells in Sweden; kalimba and congas in Kenya; electric piano and harp in Italy; a recorder in Wales; a harmonica over jazz chords in France; harp, darbuka and tambourine in Corsica). Options → Music chooses Off, Menus or Always (Always also plays quietly during a stage). A tune resumes where it left off. The drums, percussion and instruments in `samples.js` are recordings from the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) (public domain, CC0), listed in `tools/vcsl.txt`; `python3 tools/samples.py` (needs numpy and scipy) fetches them into `tools/vcsl` and rebuilds the bank. The two pads are rendered by the same script, and the acid line, the basses, the wind synth and the brass are synthesised live.
- **Garage** (`garage.js`): the garage and workshop show the car alone under a lamp in a big dark hall. The right stick, or W A S D, moves the camera around it; left alone it turns slowly.
- **Menu sounds** (`blips.js`): a tick for the cursor, two-note chimes to confirm and to go back, and a rising flourish when a stage is chosen. All synthesised, on the Beeps and impacts fader.
- **Liveries**: in the Garage, D-pad up/down or the arrow keys cycle three paint schemes per car. The choice is saved per car and also applies to the ghost.
- **Performance**: building a stage's scenery takes about 60 ms, down from 100 ms. A frame costs well under a millisecond of script time on the development machine. Add `?fps` to the address to show the frame rate.

## Phase 4: replayability

A plain launch opens the main menu over the selected car. A link with `?seed=` still goes straight to the grid.

- **Quick Rally** generates a fresh special. On the grid, D-pad up/down changes the rally: Finland (gravel), Sweden (snow) or Kenya (dirt). The surface changes the friction available to each tyre, so braking distances, corner speeds and the co-driver's lead all follow from the same tyre model. Snow has about 62% of the gravel grip, Kenyan dirt about 90% with longer straights.
- **Personal records** are kept per road, rally and car, with all four splits. The grid shows the best time, and split differences during a run compare against it.
- **Ghost car**: the record run is replayed as a checkerboard car from GO. Turn it off under Options or in the pause menu. The sixteen most recent ghosts are kept. Older records keep their times.
- **Time Trial** lists the Daily Special, seed entry, favourites and the ten most recent stages with the selected car's best time. The Daily Special uses the local date to fix the road, rally and car.
- **Sharing**: Create or L on the grid or results copies a link such as `?seed=42&rally=swe&car=delta`, and puts it in the address bar. Enter Seed takes the number and rally by pad or keyboard.
- **Championship** runs three rallies of two specials in one car against seven rivals. Each rally scores 10-6-4-3-2-1 on combined time. Rival times come from a speed profile of the actual road under the same friction limits, then each driver's pace, home rally, form and occasional trouble. A stage cannot be retried once finished. Leaving before the finish lets you start it again.
- **JDM styling** opens first in the Workshop for the RX-7, Supra, AE86, Silvia and Skyline. Mix a Street or Circuit kit, painted or black overfenders, a vented carbon bonnet, a spoiler delete, ducktail or GT wing, and three wheel designs. Highlight a row to frame the part, then use the right stick or W A S D to inspect it. Styling saves per car and leaves handling unchanged. The mechanical ride height and exhaust settings also change the model. Returning to stock resets both styling and mechanical settings.
- **Workshop** (last row of the Garage, × or Enter) tunes the selected car. Left/right on the top row turns the page, up/down picks a part, left/right changes it. Each car keeps its own setup, saved with the options. Five mechanical pages: **Engine** (build, turbo size or a turbo kit for the AE86, boost, anti-lag, exhaust), **Driveline** (final drive, front, centre and rear differentials from open to welded, torque split), **Chassis** (weight, weight bias, ride height, springs and dampers, anti-roll bars), **Geometry** (front and rear wheel spacing, steering angle, Ackermann, front and rear toe) and **Brakes + Tyres** (brake force and bias, hydraulic handbrake, front and rear tyre pressure). Every mechanical item changes the data the simulation already runs on: mass, torque, coupling stiffness, wheel positions and angles, tyre stiffness and grip. □ (or F) fits a drift setup, △ (or N) twice returns the car to stock. The Daily Special is always driven stock. Records and ghosts do not record the setup they were set with.
- **Garage** selects the class, car, livery and tyres: up/down picks a row, left/right changes it. The third car is the **Subaru Impreza WRC**: a longer wheelbase, an even torque split and the lowest centre of mass of the three, so it transfers less weight and rotates more gently. Use `?car=impreza` to select it from a link.

Everything is stored in the browser's local storage for the address the game is opened from, so `file://` and a local server keep separate saves.

## Phase 3 test drive

The **Lancia Delta Evo** is selected on launch. Its five-speed gearbox, slight rear torque bias and greater yaw inertia give it a different response on corner exits. The **Peugeot 206 WRC** retains its six-speed setup. Both use the same per-tyre grip, braking and weight-transfer model. These are game tuning values.

Try a run in the Delta, retry, then press D-pad left on the grid for the Peugeot on the same road. The practice loop also accepts car changes before moving. Use `?seed=1&car=206` or `?seed=1&car=delta` to choose a pairing directly.

The English co-driver speaks in bundled clips of a neural voice (Kokoro, British male), so it works offline. Click the game once to enable audio. **Normal** adjusts the warning distance with speed and braking room. **Early** adds about a second of lead at speed. Changing to either setting plays a sample. **Off** keeps the pace cards and car sounds. **Sound** mutes everything. The untimed practice loop has no pace notes.

Listen for distance in metres followed by direction and grade. “One twenty, left six” means a near-flat left in about 120 m. The number says how far you turn the wheel: 6 is a kink you barely steer through, 1 is a hairpin near full lock. “Hairpin” and “square” replace the number for switchbacks and right-angle corners. “Minus” or “plus” says the corner is at the tight or easy end of its number; “short” or “long” says how long you hold the lock. “Tightens three” means the corner closes to a three. “Don't cut” warns of a rock or tree on the inside. “Into” links whatever follows within 30 m, read in one breath. The pace cards show the same: R5- or L4+, with strips for the rest. The engine dips while the co-driver talks.

## Driving a special

Each launch generates a point-to-point gravel road with a new seed. The start panel shows its name, distance, route and seed. The yellow dot is the start. Red marks the finish. Hold the throttle through the countdown. Timing starts at GO.

- The top-centre calls show the next features and their distances. **L1** means a tight left, **R6** means a fast right. Lower numbers mean sharper bends. A red **TIGHTENS** strip warns that the radius decreases. Jump, crest and bridge calls use yellow symbols.
- The lower-left line follows the next stretch of road. The bar shows distance remaining and three intermediate timing points. The clock stops as the car crosses the finish.
- Roadside trees, rocks, bridge rails, Corsica's stone walls and the poles of the start gate are solid and slow or deflect the car. Sweden's snowbanks are soft: the car can lean on them through a bend. Marker posts, chevron signs, braking boards, banners and the start and finish fences are breakable: below their strength they hold like any obstacle, above it they snap off and take their share of the car's momentum, then tumble and settle in the verge. They stand again on a retry, and the replay car knocks them down as it passes. Hold Square to recover. Leaving the stage corridor also triggers recovery. Each recovery costs four seconds and puts the car a few metres back. Low scrub, flags and the crowd have no collision.
- **Retry special** keeps the route and compares cumulative splits against your personal best in the selected car on this road.
- To revisit a seed, use Time Trial → Enter Seed, or append `?seed=206` to the local game URL (add `&rally=swe` or `&rally=ken` for the other rallies). The seed in the start panel and results identifies the current route. Use `?practice` for direct access to the original loop.

## Testing the weight transfer on the practice loop

1. Approach the first long right around 70 km/h. Hold a steady steering angle and ease off R2. The nose should bite and the rear should start to come round. Feed R2 back in gradually to settle the car. Too much throttle pushes the front wide.
2. Repeat that entry, keeping some L2 pressure as you turn in. Compare the rotation with a simple lift. Brake earlier than in the original build. The tyres share their available grip between braking and turning.
3. At the hairpin on the right of the map, turn in before tapping Cross for about a quarter second. Release it and use throttle and countersteer to catch the slide. Holding Cross too long can spin the car. Try it on a straight with the stick centred to compare.
4. Let the two right tyres cross the gravel shoulder onto grass and gently brake. The car should pull left toward the higher-grip side. The effect reverses on the opposite verge.

For the review, note the speed and corner, whether the front pushes wide or the rear comes around too quickly, how easy it is to catch a slide and whether the chase camera shows enough of the exit.

## Scope and checks

The Peugeot 206 WRC retains its automatic gearbox and per-wheel tyre model. Specials add slopes, banking, airborne motion, landing compression and collisions. The 1.64 km practice loop stays flat and untimed. The [design plan](DESIGN.md) covers later phases.

The simulation uses 120 Hz steps and renders at the browser's animation rate. From this folder, run the following checks.

- **Telemetry**: press `G` (or add `?debug` to the address, or use Telemetry in the pause menu) for the handling overlay. It shows a plan view of the car with each tyre's steering angle, force, friction circle, load, suspension travel (mm, positive when compressed), slip angle, slip ratio and grip in use; the body slip angle, yaw rate, balance, g and load split; a g-g trace and front/rear grip history; and force, heading and travel arrows on the car itself. `H` cycles slow motion (×0.25, ×0.0625, frozen), `J` steps one physics tick while frozen and `K` saves the last 30 s as CSV. A run that used slow motion sets no record. The overlay lives in `debug.js` and only reads the car's state.
- `node tests/drive.cjs` checks the tyre model, which wheels drive under FWD, RWD and AWD, tyre choice, brake and throttle response, rear lock, grass, reverse and practice laps for each drivetrain.
- `node tests/stages.cjs` drives ten consecutive seeds and checks the route, timing, jumps, pace calls, collisions and recovery. Use `node tests/stages.cjs 100 delta` or `node tests/stages.cjs 100 206` to check a longer run and both speech schedules for a specific car.
- `node tests/season.cjs` drives every rally in both cars with a careful reference driver scaled to the surface, then checks records, ghost storage, favourites, the daily special and whole championship seasons. `node tests/season.cjs 10` covers more seeds.
- `node tests/net.cjs` checks the contact between two cars (momentum kept, a chasing car held behind the leader), then starts `server.js` and plays a room through: joining by code, the relay, the timed start and a change of host.
- `node tests/mouse.cjs` checks mouse navigation and scaled hit areas in Chrome with Puppeteer.
- `node tests/pad.cjs` checks the browser with simulated gamepad, keyboard and four-device wheel inputs and renders a co-driver call through Web Audio. It needs Puppeteer available to Node. Set `CHROME_PATH` to the Chrome executable if Puppeteer doesn't have its own browser. It does not exercise USB or Bluetooth hardware.
- `node tests/wheel.cjs` checks shifting, clutch, pedals and force output. With the wheel dependencies installed, `python -m unittest discover -s tests -p test_wheel.py` checks a virtual SDL wheel and the force limit and timeout with a simulated motor.

### Rebuilding the FFB downloads

The two root ZIPs are static files for GitHub Pages and the Node server. Run `python3 tools/package-wheel.py --check` to check their integrity and compare the included helper and launchers with the project sources. To rebuild both, place the [Python 3.13.13 Windows embeddable package (64-bit)](https://www.python.org/downloads/release/python-31313/) in a temporary directory, then run these commands using that directory in place of `/tmp/ffb`. The packager verifies the runtime and wheel checksums before bundling them.

```sh
python3 -m pip download --only-binary=:all: --platform win_amd64 --python-version 3.13 --dest /tmp/ffb PySDL2==0.9.17 pysdl2-dll==2.32.10 websockets==15.0.1
python3 tools/package-wheel.py --windows-from /tmp/ffb
python3 tools/package-wheel.py --check
```
