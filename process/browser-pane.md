# Verifying in Claude Code's Browser pane

Read this before any verify in the Browser pane (the `preview_*` and browser
tools). It is specific to Claude Code; see [CLAUDE.md](../CLAUDE.md). The
pane is Chromium, usually hidden, and the user plays in Firefox, so the pane
proves wiring. Feel, timing and Firefox-only behaviour belong to the user's
eye. The recipes for particular checks (a build, the store, the failure
plate, the settings and data rows, a run's screens, a layout) are in
[browser-pane-recipes.md](browser-pane-recipes.md).

## Start with the probe kit

`window.__probe` (DEV only; `src/dev/probe/`) holds the pane's known traps
in code. Start the server with `preview_start` and the `dev-preview` config
(port 5191; the user's own dev server is usually on 5173, and the desktop
app can stop the server between turns). Then:

- **The first call is `await __probe.ready()`**, and it is the first call
  after any navigation or reload. It waits until the page is live and
  returns a report: the URL, whether frames are running (`frames:
  'stopped'` in a hidden pane), the canvas and viewport, the scene, the
  run phase, `page` (the load; a reload changes it), the build's ID,
  the store's status (its adapter, whether it can save) and `lock`, the
  tab's side of the two-tab lock (`held`, or `elsewhere` in a second tab of
  the same origin, which then saves no run). It fails by name
  rather than let a read see a broken page. Each failure says what to do:
  - "not live after 30 s": call it again. The dev server's stand-in
    `__probe` waits while a fresh server holds the page's modules, which
    takes about a second. It took 40 s while the server's file watcher
    covered the fuzz output, and 4 to 11 s while it covered `scratch/`
    (`server.watch.ignored` in `vite.config.ts` now skips both), so a slow
    first load again means it is watching too much.
  - a stylesheet that failed to load (editing `vite.config.ts` restarts
    the server and can drop a request in flight): `location.reload()`.
  - a 0×0 page or canvas (a hidden pane): `resize_window` to 1280×720.
    Reset to `desktop` when you're done; after a reset the hidden pane
    can be 0×0 again.
  - a canvas box that isn't the page: the layout is off.
  - a page whose failure plate is up (below), with the plate's text. A
    boot that failed has no kit, so read its DOM directly; a page that
    failed while running is halted: `location.reload()`.
  - a URL that isn't the one `go()` asked for (below).
  A stale drawing buffer is fixed by one `resize` event, and the report
  says `resized: true`.
- **`__probe.go(query)` sets the URL** (`go('bp=board-quarry')`), only
  after a `ready()` on this page: a URL set earlier can be replaced by the
  pane's own first load. The call ends in a navigation (the tool says the
  script was cut off); the next call is `await __probe.ready()`, which
  names any pair the new URL lacks. A board fixture replaces the run dials
  in its URL, so `bp=board-…` with `seed=` beside it fails there.
- **`__probe.frame(dt = 0)` before any read that follows a change.** A
  hidden pane runs no frames, so a read after a camera or dial change
  otherwise sees the previous view. It runs one frame of the loop's own
  body (the scene tick, the depth sort, the render); `frame(0)` never
  advances the sim. The loop itself draws the overlays one frame behind a
  camera move (TODO §112); `frame()` accounts for it.
- **`__probe.pixels({ x, y, w, h })` reads a crop of the canvas** in CSS
  pixels from the top-left, rendered and read in one call (the drawing
  buffer isn't kept between tasks): a hash, the mean, distinct colours, and
  each pixel as `#rrggbb` for a crop of 256 pixels or fewer. `{ show: true }`
  also draws it magnified in the page's top-left for a screenshot (the
  `zoom` action crops a screenshot but doesn't magnify it: a 1280 × 720
  page came back in an 800 × 450 frame); `__probe.hide()` removes it. The crop is the
  WebGL canvas only: the bars, badges and hitsplats are DOM.
- **`__probe.drive(opts)` plays the run**: each phase's command, battles
  fought by hand-driven frames through their outro, a seeded pick for the
  choices (`seed`, `policy: 'first'`), and `withdraw` at every press-on
  offer (`press: 'pressOn'` fights on). It returns at the run's end, at
  `until` (a phase), or at its 20 s limit, where the next call carries on;
  `audit(frame)` runs on every `every`-th battle frame (10), rendered
  first, and each string it returns is a finding. The report has the
  phase, battles, commands per phase and a log hash (the same seed and
  options, the same hash). A command that changes nothing throws, since
  the run would stand still, and so does a phase whose scene is not on
  screen, by both names.
- **`__probe.journal()` is the run's journal** as Game holds it: the one
  being recorded, or the finished one once the run is over (null with no
  run). Every drive report carries `stateHash`, the hash a replay of that
  journal must reach. Under the runner, `drive-run.js` with
  `'--arg={"journal":true}'` (or the same JSON in a file, `--arg-file=`)
  puts the journal in the report, and
  `npm run replay -- <report.json>` replays it under Node and compares the
  two hashes (a dev build of a dirty tree is stamped `-dirty`, which the
  tool refuses without `--force`).
- **`__probe.check()`** is the canvas check every kit read makes.
- **A call the tool gave up on** (it stops waiting at 45 s) keeps running
  in the page. A long kit call stops as soon as a later kit call starts,
  except `running()`, `hide()` and `journal()`, which stop nothing;
  `__probe.running()` lists what is still running. Your own scripts get no
  such guard, so never `await requestAnimationFrame` in a pane probe: a
  suspended one resumes a step at every later screenshot. Call `frame()`.
- **Scripted probes can skip the pane.** `npm run probe -- <script.js>
  [--seed=<n> | --board=<id> | --query=…]` runs a page script after
  `ready()` in an Electron window the user never sees and returns one JSON
  line and an exit code (README "Probing in a hidden window";
  `shell/electron/probes/drive-run.js` plays a whole run).

The kit's use was counted at Round 8's close (`npm run friction-scan`, the
`pane` / `kit` / `runner` columns) and the kit was kept, with its three
criteria retired (`archive/post-109-worklog.md` "118j — the round close",
C2 and C4).

## The page and the server

- The user's tab and yours are separate page instances. A days-old tab
  that has absorbed many Vite hot patches can run old code; when the
  user's symptom contradicts your clean measurement, ask for a hard reload
  before hunting in the code.
- Vite fully reloads the tab when a `.ts` file changes, which resets module
  state (the kit's driver, anything on `window`). `ready()`'s `page` tells
  you it happened; don't write a source file in the middle of a pane
  sequence.
- A stylesheet that `@import`s a file the dev server first looked for
  before it existed kept failing (the error overlay, `ENOENT` for a path
  outside the repo) after the file was written, on every reload, until the
  server restarted (seen once, 2026-10-22). Write the imported sheet first.
- A script fetched from `scratch/` is served as first read until the server
  restarts, since the watcher skips that folder: change its query
  (`?v=2`) after each edit.
- The dev server stamps the build's ID into each page it serves, so
  `ready()`'s `build` names the commit and the tree's state as of that
  load (`-dirty` while anything but the friction log is uncommitted), not as of the server's
  start.
- Editing `vite.config.ts`, or a file it imports (`src/buildId.ts`,
  `scripts/build-id.mjs`, the probe's `bootstrap.ts`), restarts every
  running dev server, the user's included. Two such edits back to back
  have left a server on the config between them: after reverting a
  planted change there, `touch vite.config.ts` and read the server's HTML
  (`curl http://localhost:5173/`) before trusting it.
- `window.__game` (DEV only) is the top-level `Game`: `bus`, `renderer`,
  `run`, `activeScene`, `keybindings`, `sprites`. `__game.world` is
  `"none"`; during a battle `__game.activeScene.world` is the live `World`
  (TypeScript `private` fields are readable at runtime). For logic, prefer
  a headless test.
- Stop any preview server you started (`preview_stop`) before ending the
  session; Vite's child processes outlive a killed parent.
- **Two tabs of one origin** (`tabs_create`, then `navigate`): the first
  to boot holds the run lock and the second reads `lock: 'elsewhere'`,
  can't continue and writes nothing to the run slot, for its life. So a
  tab left open from an earlier check makes the next one a second tab:
  close it (`tabs_close`) before a save or continue check. Closing the
  holder frees the lock for the next boot, not for a tab already open.
  A `.ts` edit reloads every tab on the dev server at once, and the lock
  goes to whichever boots first; a tab opened on run dials then saves its
  own new run over the slot (seen at 115g).
- **A dynamic `import()` of a module edited during the server's session**
  gives a second instance, not the page's own: `/src/render/palette.ts`
  imported that way read the default palette on a page drawn in the
  colourblind one. Read the consumer (the DOM, the canvas, `__game`).

## What the kit doesn't hold

- A hidden pane stalls the Web Animations API and holds CSS transitions at
  their first frame. A screenshot forces a real frame: take one between
  changing something and reading a computed style (a `:focus-visible` or
  hover rule can show no effect until a frame runs). Its own image can
  lag: a screenshot taken right after a call that changed the page has
  shown it as it was before (a card mid-fade, an overlay not yet drawn),
  so take a second before reading a change from it.
- Park real-time clocks before forcing real frames
  (`activeScene.countdown.advance = () => {}`), or a few screenshots can
  expire a countdown mid-probe. To freeze a whole run for a stable shot:
  `scene.clock.advance = () => {}`. (`drive()` starts each fight itself.)
- An `Element.animate()` or fade in the hidden pane sits at its start, and
  a programmatic `finish()` may never fire its event. Timing claims from
  the pane are wiring only. To catch a mid-progress visual, freeze
  `br.animator.update` and set the value by hand
  (`sprites.updateSprite(handle, { alpha: 0.5 })`), or lengthen the
  duration in config temporarily.
- A tab that un-throttles mid-session (becomes active) runs a battle to
  completion on the real loop, and `activeScene` may have moved on between
  evals. Keep probe state on `window.__x` so it survives a scene change.

## Reading state

- To check sim event timing, install a bus recorder on `window.__rec` in
  one eval, drive in the next, then read the array; it survives the scene
  swap. Hand-driving advances the sim but not the `performance.now()`-
  anchored render lerp, so this proves event timing, never on-screen
  motion. Unsubscribe and delete `window.__rec` afterwards.
- Prefer bus-event payloads to DOM reads around scene changes:
  `fadeOutAndRemove` keeps the outgoing screen in the DOM for ~180 ms, so
  a query right after a swap can return the old screen. The
  BattleRenderer's handlers run first (subscription order), so in your
  handler the hitsplat or projectile already exists.
- Catch transient DOM (hitsplats) with a `MutationObserver`, not a
  screenshot.
- Count calls by wrapping methods on the prototypes
  (`Object.getPrototypeOf(activeScene.battleRenderer)`, `__game.renderer`)
  instead of reading pixels.
- Screenshots are JPEG and smear 1–2 px detail (scanlines, stipple). When a
  screenshot contradicts intuition, read the pixels with
  `__probe.pixels()` (or sample them with `getImageData`), or ask the user
  to look natively.
- A pixel A/B of the board: park the countdown, hold shader time
  (`scene.advanceShaderTime = () => {}`), hide the sprites
  (`__game.sprites.mesh` and `bloomMesh` `.visible = false`), then read
  with `__probe.pixels()`, twice after a change so a recompile has
  settled. Plant a known error and confirm the comparison fails it: a
  flat-pixel check passed a wrong mark size that a per-shape area check
  caught.
- A pixel A/B across a reload (a code change between the captures): also
  set `material.uniforms.uTime.value = 0` on the scene's `terrain`,
  `apron` and `backdrop`, since a hold keeps whatever time the page had
  reached. Hash the whole canvas, and take the baseline twice across a
  reload before trusting a match. `archive/post-104-worklog.md` §108f has
  the procedure and its controls.
- A same-page shader A/B: swap `material.vertexShader` (with the change cut
  out) on both sprite materials, set `needsUpdate`, then read with
  `__probe.pixels()`, with a standing unit as the pixel-identical control.
- The pane renders on the machine's own GPU through ANGLE (the frame-cost
  bench's report names it), so a timing there is real hardware, in
  Chromium. An emulated viewport larger than the pane gets a canvas at
  full size, but the pane is noisier for timing than a real window.
- The pane repeats console output six times. It's cosmetic; events fire
  once.
- The `find` tool can't see text outside a control (a run of stars in a
  plain span); use a DOM query or coordinates.
- Cap a probe's output (`.slice(0, 8)`); an uncapped diff can cost
  thousands of tokens.
- Keep a long probe's source in the page's `localStorage` and run it with
  one short eval, rather than pasting it into every call; the pane's
  storage survives reloads.

## Input

- The pane is Chromium; the user is on Firefox. A dev chord that passes a
  synthetic `KeyboardEvent` in the pane can be one Firefox takes for itself
  (Ctrl+Alt+R is Reader View; gotcha #134). A new Ctrl+Alt chord has to
  clear two sets (`devKeys.ts` and the browsers' own) and get one real
  press in Firefox before it counts. The keybinding registry ignores a
  keydown with Ctrl, Alt or Meta held, so its codes are no longer a third.
- The pane's key tool delivers an empty `KeyboardEvent.code`, so anything
  bound through the code-based keybinding registry needs a synthetic
  `keydown` that carries the code.
- Enter on a focused native `<button>` does nothing in the pane: focus
  moves, no click fires. A synthetic `KeyboardEvent` runs JS listeners but
  never a native default action, so every Enter-on-button route is
  wiring-only here and a Firefox read for the user.
- Firefox's Tab order runs off the page into the browser UI, where the pane
  wraps silently; Tab-order bugs at the page edges can't be seen here.
- A click can land outside the clickable region in a narrow viewport. If it
  "succeeds" but nothing fires, use `element.click()` through
  `javascript_tool`.

## Fixtures

- A bare URL boots the menu (`ready()` reads `scene: 'MenuScene'`, `phase:
  null`): a continue check clicks its Continue, and a new run goes through
  New run and a character card, with no run until the card. Any run dial
  that parses, or a `bp=` bookmark, skips the menu (`src/scenes/menuRules.ts`),
  and `drive()` needs a run, so a driven check still puts `character=` in
  the URL. A page booted by a dial ends a run the old way (a new run, or
  character select), where a menu boot returns to the menu. `?store=deny`
  is no run dial, so it boots the menu.
- A `go()` ends the script it is called in: read what you need in one call
  and navigate in the next, or the value is lost.
- URL dials pin a run: `seed=<n>` with `layout=`, `character=`,
  `firstNode=`, `roster=`, `hops=` (a short run, to the boss). For example
  `layout=isthmus&seed=7&character=soldier` gives an event at node 0 and a
  battle at node 1. `roster=` fields any archetype. `encounter=` forces
  only nodes of a matching kind, so `firstNode=elite` is the real elite
  fixture. `firstNode=event&event=<id>` opens a run on a named event; the
  node's fight-or-page roll still comes first, so on about one seed in
  four it is a fight (try the next seed). `firstNode=rest` makes node 0 a rest, so the rest page is one
  click in; a new run's pool is full, so its option reads "Morale is
  full" until the pool is wounded (`__game.run.playerHealth = 20`, then
  `__game.poolOverlay.refresh()`, since a direct write repaints no chip).
  Under the runner, `shell/electron/probes/rest-gate.js` reads the page
  and, as two launches on one `--profile`, a run closed on it and
  continued. `bp=board-<id>` opens a board-explorer fixture straight into its
  battle (`src/dev/boardPanel/fixtures.ts`). An unseeded reload starts a
  different run, so never compare before and after across one.
- A battle by hand: `__probe.drive({ until: 'battle' })`, or
  `__game.dispatch({kind:'enterNode', nodeId})` then `{kind:'advanceTurn'}`
  to pass the pre-turn screen.
- A whole screen can be fixtured in one eval on the same run through the
  run's fields and the bus: set `run.pendingRewards` and emit
  `reward:offered`, or call `run.port.enterPort(n)` (private, readable at
  run time), which rolls the stock and emits `port:entered`.
- To force a defeat or victory, temporarily add
  `(window as unknown as { __bus: typeof this.bus }).__bus = this.bus;` to
  the `Game` constructor, then emit `battle:ended` with `{ winner: 'enemy' }`
  or `run:victory`. Remove the hook before committing. `__game.bus` is
  that same bus (a private field, readable at run time), so the hook isn't
  needed for an end screen: set `__game.run.phase` to `'complete'` or
  `'defeat'`, then `__game.bus.emit('run:victory', {})` or
  `'run:defeated'`. The end screen mounts and its way out reads the phase
  (the credits' route, 116j). It is the screen forced, not a run that
  ended: nothing a real last battle does has happened.
- Default views can mislead: a visualizer once opened on seed 1, the worst
  case in a 500-seed corpus. When an impression contradicts an instrument,
  check what the default view happened to show.
