# DESIGN.md

The single source of truth for *what* we're building and *why* it feels the way it feels. Architectural and step-by-step concerns live in `ARCHITECTURE.md` and `ROADMAP.md` respectively.

## High concept

A browser-based autobattler with a Slay-the-Spire-style run structure. The player navigates a procedurally generated node graph, choosing encounters; each encounter resolves as a deterministic, tick-based battle on a square grid populated by billboarded ASCII units. The aesthetic riffs on classic roguelikes — terminal palette, monospace glyphs — but presented in 3D with heavy shader work for a "CRT-diorama" feel. Death ends the run.

## MVP scope

The MVP is **two teams of ASCII units auto-fighting on a 12×12 grid, with a minimal node-map shell wrapping the battles**. The point of including the node map at MVP is to validate the loop, not to deliver a full progression system.

Concretely, the MVP includes:

- A 12×12 grid battle arena rendered on procedurally generated terrain
- Tick-based combat at 10Hz with deterministic resolution from a seeded RNG
- Two unit archetypes — melee and ranged — with randomized stats (HP, speed, damage) drawn within archetype bounds
- Player team of 5 starting units vs. an enemy team sized one below the player (CHECKPOINT 6 tuning — see Run structure for the full difficulty rule)
- Smooth visual lerping of units between grid cells (animation duration = move cooldown)
- Nearest-enemy targeting (Chebyshev distance, ties broken by lowest HP)
- A minimal node-map screen between battles — branching DAG of battle nodes only, no rest/shop nodes
- After each victory, the player is offered a choice of one new unit to add to their team
- Full run reset on player team defeat
- HTML/CSS UI overlay: round state, unit roster, basic node-map view

The MVP **excludes** (deferred to post-MVP): shop/economy, synergies/traits, rest nodes, elite/boss encounters, multiple unit sizes, high-level player commands, audio, persistence/save, camera rotation, line-of-sight, terrain affecting gameplay.

## The loop

1. Run starts. A node map is generated from the seed. Player has a starting team of 5 randomized units.
2. Player selects a node from the currently accessible frontier of the map.
3. Battle resolves on the 12×12 grid. Player watches; no input during battle for MVP.
4. On victory: player is offered a choice of one of N randomly generated units to recruit, then returns to the map.
5. On defeat: run ends; a new run is offered with a fresh seed.
6. Run completes when the player reaches the terminal node(s) of the map.

## Battle mechanics

**Tick rate:** 20Hz (raised from the MVP's 10Hz at E3.5). The simulation is fully deterministic given a seed and an initial unit configuration.

**Authoring convention:** all cooldowns, durations, and timers in gameplay code are authored *in seconds* and converted to ticks via the `secondsToTicks` helper in `src/config.ts`. The simulation runs in ticks; the source of truth for balance is wall-clock seconds. Changing `TICK_RATE` re-discretizes the sim but leaves balance intact — a "0.5 s attack cooldown" stays 0.5 s in wall time regardless of tick rate.

**Grid:** 12×12, square cells, 8-directional adjacency (Chebyshev distance for range checks).

**Units:**
- Single-tile, omnidirectional (no facing).
- Block movement for both allies and enemies.
- **The stats**, nine (`UnitStats`), in the order the card shows them, POW lifted above the other eight. Each archetype's bases and growth rates are in [config/units.json](config/units.json); the curves' knobs are in [config/stats.json](config/stats.json).
  - `constitution` — max HP: `hpPerConstitution × constitution`, rounded.
  - `strength`, `ranged`, `magic` — the output stats. A damage op's `scaling` names one, and its base damage is the weapon's flat `might` plus that stat: `strength` for the melee weapons, `ranged` for the bow, the pistol, the light ray and the catapult's shot, `magic` for the bolt and the chain lightning; the vial, the ice storm, the molotov, the warlock's jinx and the ice mage's icicle scale on nothing. `magic` also sets a heal's amount, the druid's Bloom's among them, and the level of the shaman's raised ghouls.
  - `luck` — crit, and some durations. A damage op's crit chance is `critChanceFor(critBase, luck) = clamp(critBase + luck × critPerLuck, 0, critCap)`, so the weapon sets the base and luck adds to it. Every strike can crit; a damage-over-time tick never does, since a crit there would count the caster's luck again and draw once a carrier each tick (pinned in `statuses.test.ts`). Luck also lengthens the hex's confusion, the wail's panic and the molotov's burn, each to a cap. A heal never crits, so the healer's luck does nothing.
  - `defense` — subtracted from every strike, after the crit: `max(minDamage, raw − defense)`, so a high-defense target cannot cancel a strike outright. A debuff may take it below 0 (frailty), and then each point below adds a point to every strike, so a debuff reaches a unit with no defense too. A damage-over-time tick (burn, bleed, poison) skips it, as does any op marked `bypassDefense`. It stays small (most bodies 1 or 2, the halberdier 3, most casters 0), because subtraction can shut out a low-damage attacker.
  - `speed` — ability cadence: an ability's `cooldownSeconds` times `max(speedMinCdScale, 1 − speed × speedCdPerStat)`, for every ability but those whose recharge is flat (`speedScaled: false`): the dash; the two area locks whose status could outlast their recharge at the speed floor, the wail and the hex, so a fast caster can't chain its status on whoever stands in the area (the grenade's stun is shorter than its fastest recharge, so its recharge scales); and the ice storm, whose 5 seconds were set flat by taste, though its freeze is shorter than its fastest recharge would be; a phase marked `scalesWithSpeed`, a charged spell's wind-up, shrinks on the same curve.
  - `mobility` — move cadence: `baseMoveCooldownSeconds` times the same curve on its own knobs (`mobilityCdPerStat`, `mobilityMinCdScale`). Signed: every unit walks from the one base, 0 is the base, a negative value is slower without limit, and the floor caps only the fast side, so a heavy unit is simply low or negative (the catapult and the shaman −14, the adventurer 6, the cavalier 7).
  - `power` — the unit's weight in its side's morale by its rarity: common and uncommon 1, rare 2, legendary 3 (§153, 2026-11-07; 1, a legendary 2, from 91b), with no growth rate, and an encounter may set it per wave entry. Its rules are the encounter loop's (Run structure, below).
- **Derived values**, computed once when a unit is built (`deriveStats`, [src/sim/stats.ts](src/sim/stats.ts)): `maxHp`, `moveCooldownTicks`, and `attackRange`, the longest reach among the abilities the unit closes to use (a leap, a pull, a buff around the caster and a pure aura set none, so the adventurer still closes to whip). An ability's cadence and a strike's damage and crit chance are resolved per ability when it is cast, from [config/abilities.json](config/abilities.json) and the unit's stats.
- Archetypes for MVP:
  - **Melee** (`M`, the mercenary): higher constitution + strength, range 1, moderate speed/mobility.
  - **Ranged** (`a`; the archetype id is `archer` since §61a — the *stat* is still `ranged`): lower constitution, no strength, ranged damage on the `ranged` stat, range 3–5, moderate speed/mobility.
- E1 ships every unit at its archetype's exact baseStats (no per-stat randomization). E3 reintroduces variety via `simulateLevelUps` (player recruits) and `scaleStats` (enemies), driven by per-archetype `growthRates`.

**Targeting:** Nearest enemy by Chebyshev distance. Ties broken by lowest current HP. Re-evaluated each time a unit's attack cooldown elapses or its current target dies.

**Movement:** A* pathfinding to a cell within attack range of the current target. Units block pathing. If no path exists, the unit waits (1 tick) and retries. Logical move is instantaneous on the tick it occurs; the *visual* sprite lerps from the previous cell to the new cell over a duration equal to the move cooldown, snapping on arrival.

**Combat:** When a unit's ability is off cooldown and a valid target is within reach, its `EffectAction` fires the ability's ops over the action's phase timeline. A strike lands unless its target dodges it (**The dodge**, below). A damage op's base damage and crit chance are taken when the action is cast; at impact it draws once from `world.combatRng` for the crit (a stream forked from the battle RNG, apart from the spawn and pathing draws), multiplies by `STATS.critMult` on a crit, and hands the result to `world.applyDamage`, the one strike chokepoint, which subtracts the target's `defense` and moves HP. `unit:attacked` carries the damage dealt and the `crit` flag, which the hitsplats colour by. Death is immediate at HP ≤ 0; the sprite plays a brief fade-out and is removed.

The config's numbers were converted when the hit roll was deleted, so that each unit's damage a second stayed roughly where the roll had it: a single-target weapon's `might` and its unit's `strength` or `ranged`, base and growth, scaled by the unit's measured hit rate, and `defense` and the buffs' strength, ranged and defense adds by the rate over every strike, about one half (the rules were pinned by `tests/strike-conversion.test.ts` until Round 11 began retuning the numbers by taste through the stat sheet, §152, which retired it). That defense rule makes every swing pay the same share of the target's defense, where under the roll a swing paid its attacker's own rate of it, so units that had hit often came out striking harder and units that had hit rarely softer; seven units' base `strength` or `ranged` then moved a whole point each, until each unit's damage a swing in play, where enough swings were measured to read it, sat within about a tenth of the roll's or at the nearer point.

**A shot's recovery (§170):** an action holds its unit through its phases, and a recovery of `fill` lasts until the ability's cadence ends, so a unit whose weapon recovers that way stands still between shots while it has a target. The ranged weapons whose cadence frees a step recover in 0.3 s instead: the bow, the halberd at reach 2, the light ray, the vial, the molotov and the chain, as the warlock's jinx and the ice mage's icicle already did. Their wielders step between shots, back from a foe that closes inside the band and after one that steps out of it, and the next shot still waits on the cooldown. The pistol and the bolt keep `fill`, since their cadence frees less than a step, and so does the catapult's shot, whose fixed phases nearly fill its cadence. Tried behind a dev dial and kept in play at 170c.

**The dodge (Round 13, signed at 165a):** a passive ability: no ops, a `dodge` block (`{ dodges, strikes }`, [config/abilities.json](config/abilities.json)), so it takes no time and never proposes. Its carrier dodges n of every d evadable strikes made at it, counted on a meter: each evadable strike adds n, and the strike that brings the meter to d is dodged and takes d off, so 1 in 3 is every third strike and 2 in 5 the third, the fifth, the eighth and the tenth. It draws nothing, so a share is exact and a watching player can count it. The meter is the unit's and starts empty each turn, since a turn builds its units afresh. Evadable is the weapon's flag: the blades and the shots are, the whirlwind's cut among them; the blasts and the bolts (the grenade, Repulse, the magic bolt, the catapult's shot, the vial, the ice storm, the lightning, the molotov) and a status's ticks are not. A dodged strike spends its attacker's action and does nothing else: no damage, no bleed or pull or knockback with it, no daemon's or packet's rule on the hit, and no camp angered. The crit is drawn before the dodge, so a dodged crit is a plain miss. A held dodger (stunned, frozen, panicked) still dodges. On the board it is the word "Dodge" over the dodger, a short whoosh over the swing's cue, and a quick sidestep and back (none under reduced motion). The meter shows nowhere. The rogue and the ninja carry one, **Dodge**, 1 in 3; the adventurer carries a lesser, **Sidestep**, 1 in 5, on either side.

**Lifesteal (Round 13, signed at 165a):** the `lifesteal` op ([config/abilities.json](config/abilities.json)), after a damage op on its phase, heals the striker by a fraction of the HP the blows removed: past defense, the crit counted, and at most what each target had left, so overkill gives nothing more. It is rounded once over the boundary's blows, so a sweep heals its striker once, and stops at max HP. A dodged blow and a blow on scenery give nothing, a confused blow on the striker's own side gives what any blow does, and a striker its own blast brought to 0 is not brought back. A chain's hops give nothing, so a def whose only damage is a chain's is refused at parse with a `lifesteal` beside it. It earns no XP, since the blow has, and draws nothing. A steal lasts a turn, as a wound does, since a turn builds its units afresh. The card shows its share beside the hit, as "+drain 100%". A daemon's hook or a packet's injected rule steals for a team by `healActor`, on `dealHit` alone: after each blow of the player's units the striker heals by a fraction of what that blow removed, by the same rules but rounded a blow, so a sweep heals its striker once a victim. The daemon **Leech Jar** does it at 0.15 for the run, and the packet **Leech** at a quarter for an encounter (§168). On the board a steal is a "+N" over the striker, as large as the HP it got back, a few red motes drawn from the struck foe to it (none under reduced motion) and the heal's tick, once a blow, the idol's and the packet's among them (signed at 168e).

**Forced movement (Round 12, signed at 158b):** an ability can move what it hits: a knockback pushes a unit away from a point, a pull draws it toward its caster (the `push` op, [config/abilities.json](config/abilities.json)).

- **The walk.** One of the eight directions, taken from where the unit stands when the push lands and fixed for the whole walk, so nothing is random; a unit on a blast's centre goes away from the caster. It slides up to its cells and stops early before the board's edge, another body (a wall included) or a cell another unit is stepping into; a pull stops beside its caster. Nothing more happens when it is cut short.
- **The fall (Round 12, signed at §160.5).** A walk that meets a chasm or deep water ends on it, and the unit falls as its slide ends: it dies as any death does, the player's units under the casualty rule like the enemy's, and the pusher is credited as the blow's striker would be (the XP for the HP the fall took, a camp turned hostile and its clearing stamped, a kill's hooks, such as the Pact of Dis Pater's bits), with no hit drawn. A pull drags a unit into a gap between it and its caster as readily. An encounter's boss (its wave entry's `boss`) stops at the edge, as does a unit moving itself; a unit already falling moves no further, and one pushed toward the cell a falling unit holds stops at its edge. The AI does not plan around falls, either way.
- **The hold.** The pushed unit loses what it was doing (a step, a swap, a swing, whose recharge is spent) and does nothing while it slides, at one fast rate for every unit (`SIM.pushSecondsPerCell`, 0.15 s a cell), so a push is a short stun; a longer one is a status the ability adds. The tile it lands on acts on it as it lands: mud poisons, water douses a burn.
- **The look.** The slide is drawn as a yank, fast off the mark and skidding to a stop, where a step glides; no bar shows over the held unit, and the yank has its own cue. A fall is drawn in place of a death's fade: into a chasm the glyph plunges, quicker as it drops, under the pit's floor, with a whistle falling in pitch; into deep water it goes under fast in a burst of spray, with a splash. The death's cry plays with either, since a fall is a death.
- **Who moves.** Never scenery, never a body larger than one cell. A camp member moves, and only damage turns its camp hostile. Several units hit at once move farthest first, so the outer ring clears room for the inner.
- **The carriers.** The grenadier's **Grenade**: a lob at a foe two to four cells off that blasts the 3×3 around it, the ring at half damage, and knocks every foe there a cell out from the centre, the centre's foe away from the thrower, stunning each for a second (no move, no attack; the stun lands before the knock, so a foe knocked clear of the blast is still stunned), on a 3.5-second recharge that speed shortens, never below 1.4 seconds, which still outlasts the stun, so no grenadier can chain it; a short recovery frees the grenadier to fall back between throws. The telekinetic's **Repulse**: a burst on itself that hits every foe beside it and throws each two cells away, on a 3-second recharge; its reach is the burst's, so the telekinetic closes to melee, and between bursts it is free to walk after the foes it threw and punch the ones beside it. The adventurer's **Snag**: a whip crack at a foe two or three cells off that drags it in beside the adventurer, on a flat 8-second recharge, after which the whip takes over. A pull fires only when the first cell of its walk is free as it is cast, so it doesn't spend its recharge on a hit that drags nothing; a knockback rides on its hit and fires regardless. A burst on its caster (Repulse, the Wail, the Whirlwind) fires only when a foe it would hit stands in it, or the caster's own target does (rubble it is breaking through, a camp it was ordered onto): rubble, cover and a passive camp beside it are hit when it fires but never set it off, so its caster walks on toward its foe.

**Leaps, blinks and charges (Round 12, signed at 158b and §161).** A leap (the Dash) carries its unit along its route toward its foe, up to its range, stopping before the first body. A blink is a teleport: with its foe within range, body to body, it lands on the free cell beside the foe farthest from where it started, so from straight on it lands behind its foe, blind to what stands between: it crosses a wall, a chasm or a crowd the dash cannot, and never lands on a chasm or deep water. While a unit's blink is ready it walks to the nearest cell from which its foe is in blink range, no line of sight needed, so across a chasm it waits on the near bank; while the blink recharges it closes to its weapon's reach. With no foe in its range, a ready blink jumps toward where its unit is walking, a tile it was ordered to or the cells from which its foe would be in range, when the walk left from the landing is shorter than the walk from where it stands by more than the blink's range, a slow tile counted at its cost as the pathfinder counts it: so it jumps a chasm, a wall or a slough it would walk round or wade, and on open ground, where a jump saves exactly its range, it keeps the blink for its foe. A leap or a blink that carries a hit strikes its foe as it lands, only if the foe is still within reach; a leap that carries one fires only from its minimum range, and only when its landing puts the foe within reach. A charge is a rush at a foe three or more cells off, along the straight line sight takes, at a forced move's speed (0.15 s a cell): the charger stops before the first body, wall, chasm or water, so it never falls, and before the cell a unit is stepping into, which counts as that unit when it will be there before the blow lands, so a foe walking in is met in its stride; if a foe stands there (its target, or another foe in the way) it strikes as it arrives, harder by a little for each cell it ran, and knocks the foe back, which can drop it. Through the rush the charger holds its start, its landing reserved, and arrives only as its blow lands, so a foe beside the landing has no one beside it to answer before the blow: a wolf cannot bite and spring away from it. It fires only when it would run two cells or more and arrive against a foe, never into an ally or a wall, and a foe that stepped away before it arrived is neither hit nor knocked back. Its range sets no reach, so the charger closes and fights at its weapon's. Every such landing acts on the unit as a step's does: mud poisons, water douses a burn. On screen (signed at 161h) a leap leaves three fading afterimages, with the whoosh; a blink cuts out where it stood and fades in on its landing, a puff of motes bursting from the one cell and drawing into the other, never sliding through what it crossed, with a bright zip and a soft pop; a charge gallops, slow off the mark and fastest as it arrives, kicking up dust at each cell, to four hoofbeats, and its blow throws a ring of sparks off the foe and a small shake.

**Win condition:** One team fully eliminated. With a camp still standing, a won turn can go on at the player's choice ("Press on", under Camps); the enemy's own win waits while a camp it has struck still stands, so the camp it was pulled onto is cleared or the turn's limit ends it.

**Camps (§75):** a THIRD, neutral faction — small authored bands (bandit squatters, a ghoul nest, a toll post…) squatting the battlefield, placed by hand-authored layouts (§75) or rolled onto procedural boards from per-theme pools (§81 — below) and resolved per encounter. The design pillars, all user-signed at the 75j verdicts:

- **Passive until struck.** A camp is scenery to targeting until damage lands on a member — then the WHOLE camp turns hostile to the striking faction only (damage is hostility's single source; there is no pre-marked aggression). Camp members idle on a leash-anchored wander (dripping in through a spawn-portal anchor tile) and fight exactly like combatants once hostile.
- **A tactical wager, not a toll.** Fighting a camp is optional side content inside a battle you're already fighting: the wager is tempo and HP against the camp's reward. Kill credit is per-faction — the enemy can wipe a camp and DENY the player its reward (credit denial is the loss; an enemy-killed camp pays nobody).
- **A camp pays what it risks (Round 14, replacing the rule that camps pay bits and packets alone).** The small camps (rats, wolves, bandits) pay what a normal fight does, the pumas with a good packet on top; the toll post pays more bits. The three dangerous ones pay what a fight doesn't: the ghoul nest a captive who joins at the squad's level, the frost coven an elite's bits and packet, the banshee barrow an idol. The prizes are meant to be wanted and never needed, so that leaving a camp stays a fair choice. A turn never offers one idol twice, over its camps and its win.
- **A camp grows with the squad (Round 14).** A member's level is set over the squad's mean, as a recruit's is, so it doesn't fall behind as the run goes on. Camps still get cheaper to clear over a run, because the squad gets better at it: a healer about halves the HP a camp costs, and the other units a squad drafts help too (BALANCE 2026-12-14). Sizes run from two pumas to seven rats, and the members come in through one tile, so a camp shows one member at the countdown and is all there about 4 seconds into the fight at the most.
- **The pull (§75j2):** each turn, at a config chance, the ENEMY team is ordered onto a rolled camp's primed member (`engage{neutral}` — the first consumer of the enemy objective system). The enemy's first blow aggros the camp against the enemy, and the fight cascades naturally — battles stop being static two-line affairs without any scripted "AI seeks camps" special case. Rubble-gated camps auto-break (§75k/k2: the route-gating rubble is chipped, gate by gate). **Boss boards are EXEMPT (§83d, user-signed 2026-08-20): the boss-side wave defends the pool, never diverted — a design-coherence call made free by measurement (the §83c bracket read the pull outcome-irrelevant at n=120 either way).** Camps still spawn and aggro normally on boss boards.
- **Once a fight (Round 14, signed 2026-12-12).** A camp cleared by either side is gone until the next encounter, so it pays the player once, and one the enemy clears is loot lost for the fight. A camp only hurt stands whole again next turn, as every unit does.
- **Press on (Round 14, signed 2026-12-12).** When the last enemy falls with a camp standing, a half-fought one included, the player chooses: press on, by clicking the camp's unit the squad is to go for, or withdraw with the win. Nothing is picked for them, since a third of presses land their first blow within two seconds, too soon to choose again. It is asked again after each camp it clears, with the clock stopped: a healer left waiting beside a camp on a running clock brings the squad back to full, which would undo the wager. The wager is the squad's: a unit lost pressing on is a casualty like any other, so pressing on can end a run, while the turn's own limit charges nothing more once the enemies are down. A squad that neither steps nor strikes for `pressStallSeconds` withdraws. Nobody is asked when no one left can strike, since a healer alone can't take a camp. The bots always withdraw, so the board's numbers are measured without it.
- **What a camp says (Round 14).** A camp has no card, so one of its members wears its name on the board. What it pays is not said, as it isn't for an encounter: the player learns it, and the reward screen names the camp on each of its rewards so they can. A camp worth more should look it. Every standing camp shows its label while the board stands still (the countdown, a pause, the press-on offer); in the fight only the camp under the pointer does, and the pause key is the route without a mouse. The offer itself is a strip under the enemy's gauge, in place of its fallen cards, or over the player's cards where a camp stands behind the first place: how to press on, Withdraw with its key, the most morale pressing on can cost, and, when losing the whole squad would end the run, that it would.
- **Identity per-ENCOUNTER, pull per-TURN:** which camp spawns rides the per-encounter terrain seed (re-fighting a node shows the same camp); whether the enemy is pulled re-rolls each turn. Under 77d3's keyed streams the per-turn-identity option is one key index away (`'campSetup', turn`) but stays dormant by the signed verdict.

**Procedural parity — "Uncharted Ground" (§81):** procedural battlefields carry the same content vocabulary as authored ones, flavored by the SECTOR's theme (all knobs config-envelope-dialable, user-signed 2026-08-17):

- **Per-theme tile palettes:** grassland hills/mud · swamp mud + big pools deepening to impassable deep water · tundra ice/deep/hills · desert sand + sparse oases · barren hills/sand · forest hills/mud with thicker cover, every wall of its procedural board a tree (one of the three by a hash of the cell and the board's seed, no draw) and every window in its tree lines a shrub `♧`, the half cover's play under the trees' suit; a layout of any theme names its own, a tree on a wall or the shrub on a half cover (`archetype` on the coord), and a tree or shrub is never destructible · **volcanic hills/sand + SPARSE FIRE** (a deliberate revert of the "fire stays hand-authored" call — too thematic to skip; kept low, never on a ford, volcanic-only). Deep water counts against the obstacle budget and both generator guards drain it to shallow rather than sealing the crossing.
- **Per-theme camp pools + density:** most procedural boards carry a camp (density 35/45/20 for 0/1/2 sites — procedural maps are rare enough to warrant more spice than authored ones). Pools: bandits/toll-post on grassland/barren/desert, ghoul-nest/banshee-barrow on swamp, frost-coven on tundra, a wolf den, a rat burrow, a puma's lair and the bandit squatters on forest; **volcanic deliberately EMPTY** until a thematically appropriate resident exists ("nothing lives here" is coherent for the fire theme).
- **Placement fairness:** camp sites roll a mode — symmetric **pairs** and the neutral **mid-band** split evenly, with free/asymmetric placement as a RARE spice (45/45/10) — and always stand off the spawn bands. Which camp a site becomes stays a per-encounter roll (the §75 identity verdict, unchanged).
- The camp dose is structurally independent of terrain (placed last in the roll), so density tuning never re-shapes maps.

**Auras (§76):** a passive radiating buff — authored on the carrying ability's def (`aura: { radius, statusId, affects }`, [config/abilities.json](config/abilities.json)), either a pure aura (Inspire) or a rider on a weapon. Executed by a World pass each tick: every LIVE carrier sustains the aura's status on every live unit within Chebyshev `radius` (footprint-aware; `"board"` is everywhere) that its `affects` admits, through the same sustain chokepoint as the 27d tiles — so stepping out of range LINGERS the status for its own authored lifetime (the "warmth fades" feel), and overlapping same-status auras top up to one expiry (carrier-order-proof, replay-stable). Renderer legibility (§76g2–g4): recipient status pips + a boundary-mote ring + a radiating square wavefront (the honest shape of the Chebyshev metric), all in the aura status's pip color; how the range shows is a setting since §116: `track`, the default (waves that follow their carrier), or `fill` (motes over the whole area); `fixed` lost the A/B and was deleted with the `__auraFx` console switch. First carrier: the Officer's `inspire` (r4 → `inspired`, +2 mobility and +1 defense, 5s); the Commissar's `drive` (r4 → `driven`, +2 speed, 5s) since §170; the Druid's `bloom` (r3 → `blooming`, a heal of the druid's magic every 2 seconds, 4s) since §177. Since §177 neither reaches its own carrier (`affects: ["allies"]`): each carrier's base stats hold its own aura's amount instead (the Officer and the Generalissimo MOB 5 DEF 2, the Commissar SPD 8), so its card shows what it fights with. Scope guards held: no aura stacking policy (two auras of one status top up to one), no constitution auras. So two Officers in range each fight one Inspire above a lone Officer, since each takes the other's.

**Who an effect reaches (§176):** an area, the board, an aura and a status's override each name who they reach in `affects`, a list of four names by how a unit stands to the caster: `self`, the caster; `allies`, its side but itself; `hostiles`, the other team and every camp member whose camp fights the caster's team (for a camp member's cast, each team its camp fights); `neutrals`, a camp member whose camp doesn't, and scenery (for a camp member's cast, each team its camp doesn't fight). The camps stand on one side with the scenery, so a camp member's allies are every camp member on the board, whichever its camp, and the walls; a camp member moves from neutral to hostile the moment its camp turns on the caster's team. Every damaging area ships on hostiles and neutrals, so a grenade breaks rubble and hits every camp member, and a camp's hex leaves rubble whole; the Mending Rite ships on allies and self, Inspire and Drive on allies alone, and the Druid's Bloom on allies, neutrals and self (§177). Which units can be hit at all is the hit rule's (a wall never is), and a heal or an aura skips scenery whatever its list. A **totem** (§178) is scenery that carries an aura: it has no owner, so it reads its list from the player's side, its allies the player's units and its hostiles the enemy's and every camp member whose camp fights the player. That is a viewpoint for its aura, not an allegiance: as a target it is scenery to every caster, hit by an order or an area (the enemy's included) and never sought on its own. It looks like what it does: its glyph a sign (`⚕` the healing totem, `☥` the wellspring, `☨` frailty), its body wood, a dark brown, whatever it gives, so it reads as an object on the board and not a side (a body in its status's hue read as friendly), without bloom, as all scenery, on a breakable's dashed plate; its aura's ring and motes carry the status's hue. A neutral's def may name its body's hue (`color`: stone, cracked stone or wood); a totem's default is wood. A layout places its totems (`totems` in `config/layouts.json`), each on a cell clear of other scenery and of every spawn tile, and never on the only way between the two sides, since the AI breaks a totem only on an order. Confusion sets a caster's areas to all four names, itself among them. The attack editor shows the list as four checkboxes.

**Board reach (§169):** an ability may take the whole board (`target: { "kind": "board", "affects": … }`): every unit `affects` admits that can be hit, wherever it stands. It sets its carrier no distance to fight at, has no range, centre or ring, and proposes when someone it is for is on the board, as a burst on its caster does. Hostiles and neutrals are as an area's: scenery that breaks and every camp member among them. An aura may reach the whole board too (its `radius` is `"board"`): it draws no ring and no wave, having no edge, but sends a mote from its carrier to each unit it reaches, so its reach reads as the units it touches; the wellspring totem carries one. No aura draws off the board: at the board's edge its ring stops. A heal may take the board or an area: it mends each ally there but scenery, a ring's by its share, and an ability that only heals is cast when one of them is hurt, as the healer's is. The **Mending Rite** is the one board ability: the shaman `s` (legendary, the raise's ghouls at his side) mends every ally on the board and himself by 6 and his magic, every 12 s whatever his speed, before a raise when both are ready. An enemy's shaman mends its own side, a camp's mends every camp on the board, and a confused one mends both sides. A cast plays one cue and runs a cyan ring out over the board (none under reduced motion), each mended body silent under its number and twinkle.

**Stat identity (§76e/f):** the prc/eva doctrine of aimers and dodgers went with the two stats in Round 9; a weapon's former aim lives on in its converted `might`, and a dodger's evasion in the dodge, an ability. Four §76f archetypes joined the draft pool: **Rioter** `f` (molotov, squishy, luck-flavored) · **Gunslinger** `G` (pistol, archer-shaped) · **Halberdier** `H` (reach-2 wall) · **Officer** `O` (rare support — a weapon and Inspire, the first composed weapon+aura kit; its `O` wears the epaulettes since §160). Since §170 his weapon is the **Sidearm**, a service pistol on `ranged`, every 1.5 s at two to four cells, so he fires from behind his line with Inspire over it, where the cane he carried before walked him into the line first, and he died the most of the six in his hand. The other three also fight on the enemy side, in the Generalissimo's and the Witch Hunt's waves (`config/encounters.json`); the officer fights there only as the Generalissimo, under a record of his own (below).

**The elemental mages and the prodigy:** act 3's Elemental Trio fields three mages, one a wave: the **Stormcaller** `z` (legendary, in the draft; the mage's body with less constitution; **Chain**, cast on a one-second wind-up that speed shortens, which strikes its target and arcs to two more foes, each within three cells of the last, each taking 0.6 of the strike before), the **Luminant** `L` (an enemy only; the archer's body; the **Light Ray**, at a foe two or three cells off, which blinds: the foe wanders, and acts only on what stands beside it) and the ice mage. The stormcaller and the luminant also fight in act 2's Witch Hunt, whose last stage the luminant leads as its boss beside two prodigies. The **Prodigy** `P` (legendary, out of the draft, so a player gets one only from an event) starts with the mercenary's sword on a slightly weaker body, and its growth rates have the highest total in the catalog, so a level is worth more on it than on anyone.

**Round 12's newcomers (§160, §161, §161.5):** the **Grenadier** `g` with the epaulettes (uncommon; the archer's body, the Grenade), also an enemy among the Artillery Company's skirmishers, which acts 2 and 3 both field; the **Telekinetic** `k` (rare; the mage's body at the corrupter's magic of 6, Repulse and a punch), also the corrupter's bodyguard in act 3's Dark Magic Posse; the **Ninja** `n` (uncommon; the rogue's body a step up, a **Dagger**, a one-cell blade, the **Blink**, five cells on a flat 10-second recharge, and the rogue's **Dodge**), also among act 3's Miscreants; the **Cavalier** `C` with the epaulettes (rare; mobility 7, the **Sabre**, a one-cell blade, and the **Charge** from three to five cells on a flat 10-second recharge, 2 might and 1 more a cell run, and a knockback of a cell), also an outrider in act 2's Warband Vanguard. The **banshee's Wail** is a burst on the banshee now, radius 2 with the panic kept, so the banshee walks into the line to scream rather than lobbing it from four cells, and scratches the foes beside it between screams. A burst caster's basic attack (the telekinetic's **Punch**, the banshee's **Scratch**) is melee, might 1 on `strength`, which both have at 0; the burst outranks it and recovers in 0.3 s, so the caster swings and walks between bursts. The **warlock's Hex** is a special over a weak shot, the **Jinx**: five cells with the hex's floor of two, so the warlock's band is unchanged, might 1 on no stat, every 1.5 s; the hex outranks it, and both recover in 0.3 s, so the warlock shoots from its band between hexes and steps away from a foe that closes, and a shot under way when the hex comes ready holds it back by at most that 0.3 s. The **ice mage's Ice Storm** is a special in the same way over the **Icicle**, the same shot, on a flat 5-second recharge, so the ice mage throws four or five icicles between storms. The **ronin** carries a **Whirlwind** beside its katana: a cut at every foe beside it on a flat 5-second recharge, over the katana's priority and with a short recovery, so it opens with a spin and swings the katana between spins. The spin is drawn as the explosion's eight sparks swept once round the ronin at its blast's edge, with no flash.

**Round 13's newcomer (§168):** the **Vampire** `v` (rare; a thin, quick body, CON 18 and SPD 8, and the **Bite**, might 2 at one cell, whose lifesteal of 1 gives back all it removes), also an enemy in the first wave of act 3's Dark Magic Posse, one of him beside the shaman and the warlock.

**Round 14's newcomer (§177):** the **Druid** `D` (uncommon; the healer's body, magic, movement and panic immunity), in the draft and in no fight. Its one ability, **Bloom**, is a pure aura of radius 3 that sustains **Blooming** on its allies, itself, and every camp member whose camp doesn't fight the druid's team, so a neutral camp beside it mends too. Blooming is the druid's own status: a heal of the druid's magic every 2 seconds, read live, so where the healer mends one unit the druid mends everyone near it a little. A unit in two druids' rings blooms once, by the druid that reached it first, and the other takes it over when that one falls. Its `rangeCells` is the radius, so the druid holds within three cells of a wounded ally, as the healer does, rather than walking into its melee.

**The beasts (§144):** act 1's wilds field six enemy-only archetypes (`draftable: false`), each a drawn letter with the ears and each on a shipped body's numbers until §146 bands them: the **Giant Rat** (the ghoul's, Gnaw), the **Wolf** (the bandit's with the adventurer's mobility, Harry: a bite and a spring back, the rogue's Gambit at the bite's numbers), the **Fox** (the rogue's with less strength, Swipe and the Dash), the **Puma** (the adventurer's, Swipe and Pounce), the **Tiger** (the reaver's, Rake, with bleed) and the **Bear** (the halberdier's, Maul at reach 1). An attack is named for the animal, never a weapon's name, and a shared move is one row: the fox and the puma both Swipe, the fox weaker by its stats. The puma's **Pounce** (§161, signed at 158b) is a leap and a strike at a foe three or four cells off, with no recharge to speak of: it fires only from three cells or more, and only when it would land beside its foe, so it fires again only when a gap reopens (a new foe, or its foe moved off). The fox keeps its Dash, which carries no strike.

**The reskins (§166):** a unit can extend another, giving its own name and only what differs, so the two stay alike where neither says otherwise. The **Soldier** `S` with the epaulettes is the mercenary where a hired sword doesn't fit: the same body and Sword, an enemy only, in the ranks of act 2's Warband Vanguard and of the Generalissimo. The **Draftee** `d` is the mercenary with a weaker body (less constitution, strength and defense), in no fight and no draft of his own: the commissar calls him up. The **Generalissimo** (§170), act 2's boss in each of his three stages, is the officer as he fought before the Sidearm, under his own name and the officer's `O`: an enemy only, with the cane, Inspire and that body, each given in his own record rather than taken from the officer's, so a change to the officer leaves the boss alone. The **Commissar** `c` with the epaulettes (§170, rare) is the officer with the cane he carried before the Sidearm and no shot (`ranged` 0), the officer's mobility 3 and defense 1 given in his own record and speed 8, Drive's +2 held in his base (§177), and two abilities in place of Inspire: **Drive**, an aura that gives allies within four cells +2 speed for 5 s, refreshed (the status **Driven**, an orchid `↠`), and the **Call-Up**, a draftee at the commissar's own level every 12 s on a flat recharge, two alive at most, the first half a second into the fight. He fights in the press beside his draftees, where the officer stands behind his line; 0.75 of a draftee's damage goes to his XP, as a summon's does to its caster's. He is drafted, and an enemy in act 2's Warband Vanguard, one to a wave.

**The bandit leaves the draft (§151):** the user's call at the re-cut ("They just kinda don't have any purpose"), so `draftable: false`; he stays an enemy in act 1's camps and encounters, and a scripted port stocks only draftable units, since the price book prices only those.

## Run structure

**Node map:** A directed acyclic graph generated from the seed. Roughly 7–10 nodes per run, arranged in layered hops (node rows) with branching paths between them. The player begins before the map and **selects the root as their first encounter** (a normal battle node — unless the sector authors a starting event, which stamps the root; The Periphery does since 145g, as The Start did from §74i), then advances one hop at a time, and must reach the single terminal node to complete the run.

For MVP, *every node was a battle node*. Since then: **rest** nodes (G3, a non-combat heal/XP; since §117.75 a rest stops on a page of its own, in the event page's layout and the Z-node's green, whose one option applies the rest and says under its label how far morale rises and the XP each unit banks; the page is a saved gate, so a tab closed on it comes back to it with nothing healed yet, and the option's index is the seam for rest choices), the terminal **boss** node (G3; W1 gave it an authored `kind:'boss'` encounter with the `stages` grammar), scattered **elite** nodes (W2 — an optional, harder, routable detour, `kind:'elite'`), **port** nodes (§50 — the shop dock), and **event** nodes (§74 — below). A sector that authors a **starting event** opens ON it: its root is stamped `event` and the authored beat always plays (the combat-resolve roll is ignored there) — The Periphery, act 1, ships one (the run-opening boon of §74i, The Start's until 145g).

**The encounter loop + the chip rule (H4 → §91, the casualty experiment):** every node is an ENCOUNTER of one or more TURNS; each turn is one tactical battle on a fresh board against that turn's wave. Two health pools decide it — the player's run-wide pool (persists across the run, refilled to a floor at each sector seam, §90) and the encounter's own pool (its authored `healthPool`). After each turn the CHIP RULE charges both pools (`src/run/chipRule.ts`); the encounter ends when the enemy pool empties (a clear) or the player's does (the run is lost), or at the turn cap by pool fraction. The rule is **casualties** (since 91e, 2026-09-03; it replaced the pre-§91 survivors rule, under which each pool lost the OPPOSING side's standing power): each pool loses the power of ITS OWN fallen, so a Pyrrhic win costs, the enemy pool reads as "their strength — every kill removes some", and a player's per-turn exposure is the power they fielded (the pre-turn risk line is a number they can add up from their own cards). `power` is a HEADCOUNT weight fixed per archetype by its rarity (1 / 1 / 2 / 3 from common to legendary since §153; 91b set 1 everywhere, legendaries 2; no growth rate) that an encounter may OVERRIDE per wave-unit entry (92e, 2026-09-04: a boss "worth 6" so its fall moves the pool, fodder "worth 0.5" so a wipe burns half — the designer's per-encounter lever, the catalog untouched); a summoned unit is a free body in the ledger (91e2: by the `summonedBy` stamp — a conjured ghoul costs its side nothing, a fielded one is a body like any other). A turn the driver's tick cap force-resolves (`'cap'`) ALSO pays the survivors rule as a surcharge (since 91g, 2026-09-04): a stall pays its own fallen PLUS the enemy's standing power, so kiting to the cap is never cheaper than fighting; a mutual wipe is the largest casualty turn there is and never pays it. The rule was the casualty experiment (encounter-feel-spec), kept at §93 on the user's five-playtest feel verdict; the two switches that kept the old rule selectable went in Round 8.5 (§123h). Pacing under casualties = pool ÷ fallen power per turn, so turns-per-encounter is authored through each encounter's pool relative to its wave (the §92 lever; the user's targets normal 2–3 / elite 4–5 / boss 6+). **The pools are presented to the player as MORALE** (94f, user-signed 2026-09-06 — the §93 verdict's thematic fit): "Your Morale" / "Enemy Morale" on every surface (the turn screens, the HUD, the persistent chip, the chip lines, the power tooltip) — the word for a headcount-weighted will to fight that every fallen body erodes; the config keys (`healthPool`, `playerHealthMax`) and the snapshot fields keep their names, since a rename of serialized keys is churn for nothing.

**Map generation (§77 — the braid):** maps are generated as **lanes that braid** — path strands that split and merge (occasionally three ways) as the map widens and narrows — with node kinds placed by per-route quotas rather than per-hop dice. The guarantees are design commitments, signed at 77c and enforced by a permanent 500-seed gate suite: branches don't instantly rejoin (≤25% of pairs per map; measures ~2%) and nearly always offer different content either side; **every first choice keeps shop access** (a port in its cone by hop 5); every map carries ≥1 rest, elite, port, and event; every middle hop keeps a battle; spacing is per-ROUTE (no route sees back-to-back elites; back-to-back events are legal by design); and route composition holds **≈3 events per route** at a ~55–65% combat share. Two accepted quirks, both "occasional wonky map" calls (77e3): rare minimum-width corridor maps run event-light (~2.3), and individual maps may drift visibly left or right — the ensemble is unbiased (the shear gate holds it there) and the flow reads organic.

**Events (§74):** FTL-lineage narrative beats on a flat page map — an event is pages of text + choices; a choice rolls a weighted outcome (effects + a `next`: another page, return to the map, or a `start-encounter` fight, optionally with a pinned reward table). Entering an event node combat-resolves into a normal fight at a fold-routed chance (base 25%) — "sometimes the static is just bandits." Conditions gate choices SHOWN-DISABLED with the requirement visible (a strategy game — players plan). Two authored conventions (user-signed, §74i): **the outcome page** — an event ends on a terminal page that narrates what happened, whose single acknowledging choice carries the effects (a decisive beat, not a silent map-drop; sometimes deliberately broken, but not often) — and **per-run no-repeat by default** — the engine marks `visited:<eventId>` when a page opens and the pool roll skips seen events unless the def opts in `repeatable: true` (light flavor beats). Flag-gated chains ride the run-lifetime flag store (`chainId:key`; eligibility conditions read it — the cadre arc is the shipped three-parter), and `visited:*` itself is readable as a cross-event gate.

**Recruitment:** After each victory, the player is offered a choice between 3 randomly generated units (within the existing archetypes). Each offer is guaranteed to contain at least one melee and at least one ranged option, so the choice is never "stat reroll only." The player picks one to add to their team. Skipping is not an option in MVP.

**Difficulty curve (CHECKPOINT 6, retuned at E1):** The enemy team in every battle is sized at `playerTeam.length - 1`, with composition ~60% melee / 40% ranged. The first battle is therefore 5v4 in the player's favor, but every recruit grows the enemy too, so the team-size advantage stays a constant +1 and doesn't snowball. Enemy `constitution` is scaled by `1 + 0.05 × destinationFloor` — E1 moved the scaling knob from post-derive `maxHp` to the stat itself, so `deriveStats` continues to be the single source of truth for HP. Player and enemy stat baselines otherwise share the same archetype config. E3 replaces this with per-floor `enemyLevelPerFloor` driving a full `scaleStats` pass.

**Starting characters (§63):** three characters — Soldier / Priest / Gambler — each owning a starting roster, a starting daemon, draft-blacklist additions, and within-tier draft weights. The character is the *playstyle* axis of a run. **Design principle (user-signed 2026-07-27, §68d): characters are similar in DIFFICULTY, differing in PLAYSTYLE** — a measured cross-character win-rate gap beyond paired noise (~±5pt at 40 seeds) is a tuning defect to close, never a "hard mode" to embrace. (The Gambler's −6/−5 read is the open case, pending the §68f ronin/reaver buff.)

**Defeat:** Full run reset. A new seed is rolled and a fresh map is generated.

**Saving (§115; Round 8 spec D3):** roguelike saving. There is one run and one slot, and no manual save. The game saves on its own after every choice made outside a battle and when a run starts, because closing the tab is how a web player quits and only an autosave survives that. Opening the game again offers **Continue**, which returns to the screen that was left with the same team, bits and morale; a run's end empties the slot. A battle is never saved in the middle: a tab closed during a fight comes back at the pre-turn screen before it, with that fight already seen. Nothing can be re-rolled by reloading, since the random streams are keyed per occurrence and the same choices give the same results; the edge a reload gives is knowledge only, and it is accepted. A save is refused only when the save format has changed or the save can't be loaded, not on every new build, so an upload that moves only the version's last number keeps the runs in progress (META-ROADMAP §Round 8, "The version"); a refused save shows a message, and settings and unlocks are kept (no migrations before 1.0). With the game open in two tabs, the first to open owns the saved run; the second says so, can't continue it, and plays unsaved, with the can't-save chip up while its run is on screen. A run won in either tab is recorded all the same: the record of wins is read again from storage as it is written, so one tab's win never writes away the other's. Where the browser refuses storage the game plays on and says it can't save: a notice on the menu at boot, and a chip (`⚠ can't save`, §UI idioms) on every screen for as long as it is so, which is also how a write that fails in mid-run is told. Two things a load does not bring back, both presentation: the order the deal animated in on the pre-turn screen, and a reward's already-taken rows. Continue and these notices are on the title menu, the boot screen. Quit to menu, in the settings during a run, is a closed tab by another route: the slot is left as it is, so a fight in progress comes back at its pre-turn screen, and a run that can't be saved is lost, which the button's own line says. **The backup (§116; spec D1, D5).** The web store is best-effort, so Settings › Data gives the player the whole of it as one file (Export everything: the settings, the unlocks, the saved run, the finished runs' journals) and takes such a file back (Import a backup), which replaces everything saved here and reloads the game; a second tab can't import, since the saved run is the first tab's. A file that isn't a backup, or is one from another store layout, is refused with nothing changed. Its last row, Diagnostics, copies a short report to paste beside a bug report (Copy diagnostics): the build, the browser and its window, the graphics card, the settings and how the storage stands, each stored section told by its size alone, so nothing of a run leaves by it; where the browser refuses the clipboard, the report is saved as a file instead. The same section exports the journal of the last run that ended (Last run), which is the end screen's Export run for a player who has left that screen. A refused save's run counts as that last run: its journal is exported from the slot while the save sits there, and it joins the finished journals when a new run takes the slot.

**Credits (§116; spec D6):** a static panel, opened from the menu's Credits row: the developer, Claude, the three fonts and the three bundled libraries each with its licence's name, the tools, the two sound tools, and the playtesters thanked without names. Nothing in it moves, so it has no reduced-motion form. The licences' full texts ship beside the build in `THIRD-PARTY-LICENSES.txt`, and the panel's last line says so. A run's end goes to the menu, a defeat and a win alike; the first won run goes there by way of the credits, which open over the menu once (the `progress` section's `creditsSeen`), since a first win is the moment the genre rolls them. A page booted by a run dial ends a run as it did before the menu and shows none.

**Escalation (§117; Round 8 spec D8):** the difficulty ladder. A run is played at a level, 0 (off) to 5, and each level keeps every level under it. The levels are number levers only: enemies of a higher level; larger enemy waves (more bodies, with their level budget and the enemy's morale raised alongside, so each body is as strong and the fight as long); fewer bits earned; then the first two again. Progress is per character, and a level means the same for every character. A character that has won no run plays at 0. Winning a run at the highest level a character has opens the next one for that character, so the ladder is climbed a win at a time and no level is skipped. Only a run started clean counts: one begun from a typed seed opens nothing, and neither does one begun by any URL dial but the character and its level, since a map known in advance is another test. The level is picked on character select, under the character's card, where a picker shows once that character has a level above 0 to pick; it opens at the highest level and remembers nothing between visits. A level is told in words and never in percentages: the ladder adds a lever that comes again and multiplies different levers, and a percentage would be read as a sum that comes out wrong. The end screen names the level a run was played at, when it was above 0, and after a win that opened a level, that level. The round's board has read the ladder's numbers (BALANCE 2026-10-10, §118e): levels 1, 2, 4 and 5 each play harder than the level under them, and level 3, fewer bits, read no harder on the board's arm and is kept as an economy step. Upward only: an easier setting is an accessibility question for a later round.

## Aesthetic

**World identity (locked at the §67 kickoff, 2026-07-26): dark fantasy on a
haunted terminal.** The three threads that felt like a tug are one identity:
fantasy-units-on-a-CRT is the roguelike lineage's native look (Rogue/NetHack
heritage, modernized with synthwave neon), and the run layer's vocabulary —
*sectors, ports, packets, daemons, bits, cache* — is computing language, so
the run reads as a voyage through a machine. The nautical resonance ("port,"
sector charts as sea maps) is a deliberate pun, kept. Sectors shade darker as
the run goes: act 1 ("The Periphery," forest) is beasts and bandits, act 2
("The Fragments," barren) the realm's warbands and their generals, and act 3
("The Deep End," swamp) turns occult — the cosmic-horror *mood* without
period technology. That is the shipped run since 145g; the four acts it is
being built toward are [plans/acts.md](plans/acts.md). Named
deferrals: 1920s-register archetypes (riflemen etc.) are Cluster-5 sector-
identity content, not a rider; the Roman daemon naming keeps fading out.
Each daemon is named for an object of its god (the Spear of Mars, the
Quiver of Diana), since a daemon is an item the company carries, rather than
every one an "Idol of"; moving past the Roman gods is a TODO row.
Rationale: WORKLOG §67-shape-lock.

**Reference palette** (from the user's previous game; serves as the starting vocabulary, not a hard constraint):

| Color | Use |
|---|---|
| `TERMINAL_BLACK` | Background, scene clear color, base terrain |
| `TERMINAL_GREEN` | Player units, friendly UI elements |
| `DARK_TERMINAL_GREEN` | Dimmed/idle player states, terrain tint |
| `TERMINAL_AMBER` | Primary UI (gold, timers, important callouts) |
| `DARK_TERMINAL_AMBER` | Secondary UI, dimmed states |
| `FLOURESCENT_BLUE` | Status effects, ability flashes, neutral highlights |
| `DARK_FLOURESCENT_BLUE` | Cooldown indicators, dimmed FX |
| `NEON_RED` | Enemy units, damage indicators |
| `DARK_NEON_RED` | Low-HP enemy states, defeated states |
| `NEON_PURPLE` | Elite map-nodes (the `*` glyph, W2); rare/elite content |

The palette is **enforced at art-direction time**, not by the shader. The `COLORS` table is the canonical color vocabulary code reaches for (`team === 'enemy' ? NEON_RED : TERMINAL_GREEN`); rendering doesn't post-quantize. The MVP shipped a strict palette-quant pass; B1 swapped it for a vibrancy-clamp + bloom chain after side-by-side testing — it gave smooth glow gradients (which the strict quant fought) without losing the terminal-palette identity.

**Sprites:** ASCII glyphs rendered to a monospace texture atlas at startup, then sampled per-instance on billboarded quads. The shader handles billboarding in the vertex stage. Each unit instance picks its glyph via an instanced attribute.

**Glyphs:**
- `M` `A` `R` `B` — the melee family (I5): Mercenary / Adventurer / Ronin / Bandit
- `a` — ranged unit (lowercase, classic roguelike convention)
- `r` `h` `m` `c` — rogue / healer / mage / catapult (E7)
- `@` — reserved for the player-protagonist concept post-MVP
- **Drawn glyphs** (§144, signed 2026-10-31). Where Latin runs short, a unit's glyph is drawn in our own face, ASCIIbattler Glyphs, at a Private Use Area code point, which Unicode assigns to nothing: JetBrains Mono's own letter, the unit's initial, so a player can still name it (the fallen strip writes `r×2`), with a **radical**, a mark that names the family, set at the glyph's top corners clear of the letter, in a glyph widened to make room. The beasts' radical is ears; the professional military's, officers and line alike (the officer, the grenadier, the cavalier, the soldier), is epaulettes (§160, widened from officers and elite troops at §166), set in the same corners so any letter in either case can wear it; a glyph carries one family, and the halberdier, the mercenary and the draftee stay plain. Radicals are low-res vectors, straight segments only, marks on a terminal's letters rather than a second typeface; a glyph with no letter (scenery, a swarm) is drawn from radicals alone. The trees are one rule in three looks: a drawn conifer, a drawn broadleaf and the club suit, `♣`, each blocking movement and sight as a wall does. A unit's identity rides that one character's shape, the channel that holds at every size, on the canvas and in page text. The sources and their build: `assets/fonts/asciibattler-glyphs/README.md`.

Color + bloomIntensity per instance are instanced attributes so a single draw call covers all units of all teams (B1.1 selective bloom renders sprites twice — once at natural color into the main framebuffer, once at `color × bloomIntensity` into a separate bloom buffer that's blurred and additively mixed back in — but both draws share the same per-instance buffers). `bloomIntensity` (default 1.0) is a bloom-buffer multiplier *decoupled from visible color*: 0 = no halo (sprite still visible at natural color), 1 = natural halo (blooms iff color crosses the high-pass threshold), >1 = forced glow. Used for attack flashes, charge-ups, elite tier, etc. Lerping 0↔1 smoothly fades the halo without changing the sprite's visible color — future systems (B3 HP bars going from full-glow to dim as health drops, C2 mage charge windup ramping the halo as the ability spools up) reach for this channel.

**Terrain:** One faceted prism per tile, its top at the tile's height (`TerrainRenderer.heightAt`, the one source every sprite stands on). Floor and its variants (hills, ice, sand, fire, healing) share a seeded noise band 0.3 deep; mud sits at −0.25, water at −0.4 (deep water is coplanar with shallow and told by its diagonal bands), a chasm at −1.2. Hills carry low-poly mounds, fire and healing tiles animate in the fragment shader, and a thin grid line outlines every tile. The heights are presentation: movement and combat read a tile's kind, never its height (Battle mechanics). **The terrain draws the ground marks** (Round 7.5, spec D3): each frame, a small per-tile table of marks, one under every body, evaluated as shapes in the terrain's own shader. So a mark lies on tile tops, hangs down the step faces the camera sees, and covers the hill mounds, with the terrain's own depth. The marks are the team-identity channel (**Team identity on the board**, under UI idioms).

**Post-processing:** `EffectComposer` chain — RenderPass → saturation-clamp → bloom (UnrealBloomPass with a max-channel high-pass) → scanlines → OutputPass. CRT curvature and chromatic aberration are future hooks (drop-in additions).

**Camera:** Orthographic, pitched 45° down and turned 45° about the vertical, so the board reads as a diamond (Round 7.5, spec D1; shipped at 107d). Parallel rays make a world vertical draw as a screen vertical on every tile, so a billboard stands upright wherever it is, and the far rows don't shrink: the smallest glyph at fit measured about 1.28× the old perspective camera's (§105). Yaw 0 is out: a pitched board then projects to a rectangle and reads as top-down against upright glyphs. The view is fixed for players: no rotation, pan or zoom. **Fit is the only production view** (spec D7): the whole board framed at any aspect. Scroll mode stays dev-only (Ctrl+Alt+C), and a windowed view, with the minimap and the drag, wheel and touch pan it needs, belongs to the round that builds mobile, its consumer. Yaw and glyph scale are Round 24 accessibility candidates, not settings yet.

## Input accessibility (78e, user-signed 2026-08-14; extended §100, 2026-09-17)

**Keyboard is the fast path; a pure mouse (and eventually touch) must always
be *sufficient*.** Every UI surface needs a clickable route for everything a
hotkey does — a keyboard-only affordance is an accelerator, never the sole
exit. (The rule was signed when the 78e sector-map overlay shipped with only
`M`/Esc to close — an opaque full-viewport view with no clickable way out;
the ✕ button is the corrective precedent.) Audit candidates against this rule
whenever a new modal, overlay, or hotkey lands.

**§100 extends it to the other two channels.** *Hover* is never the sole
carrier of information — every hover read (a tooltip, a hint) also opens on
keyboard focus and on a tap or long-press (the §97 tooltip's three routes);
*keyboard focus* reaches every control: a control is a real `<button>` or,
when it carries interactive children (the cards), a `pressable()` (`role=
"button"` + a tab stop + Enter / Space → its own click, so mouse, touch and
keyboard run ONE code path); an inert control leaves the Tab order by
`aria-disabled`, never `disabled` (a disabled element swallows the hover its
tooltip needs); every `<select>` has an accessible name; every screen takes
focus on present so Tab enters it first, and the two columns sit AFTER
the screens in the tree (the control column, then the chrome column) so
the walk reaches the chips before the browser's own UI. **The Space rule:** in a battle the registry's hotkeys WIN over a
focused control — Space is pause everywhere, Enter is every control's route
(gotcha #135); yielding Space to a focused button would re-fire the last
clicked one instead of pausing. A rebind (§116) moves the rule with the
key: whichever key an action holds wins, Enter can never be bound, and
Space, once no action holds it, presses the focused control as it does
outside a battle. The one exception is the settings modal
(§116): while it is open the battle is held and the registry is suspended,
so Space presses the focused control, as it does outside a battle. A camera mode is dev-only (Ctrl+Alt+C; fit
is the only production view, "Camera" above) — a shipped binding with no
click route is a bug.
The focus ring is the "Focus (100)" idiom below.

**The per-surface checklist (the Round 7 spec's exit; every row ticked
2026-09-17; re-audited and every row ticked again 2026-09-18, §103, with the 102d run-end body):** *click* =
every action has a clickable control; *keys* = every control is
Tab-reachable and Enter-activatable (Space where no hotkey claims it);
*touch* = every hover read has a tap / long-press route; *hover-only* =
information carried by hover alone; *morale* = the surface's ONE read of
the run pool ("The live bar" below — the chip, the two full gauges, or
none where no run is live).

| Surface | Controls | Click | Keys | Touch | Hover-only | Morale |
|---|---|---|---|---|---|---|
| Menu (§116) | Continue, New run, Settings, Credits (`button()`; Credits is §116j's, read by the user 2026-10-07), the seed field (an `<input>` named by the word Seed; Enter in it is New run), the word Seed (a tooltip text site) | ✓ | ✓ the user's Firefox read 2026-10-04 (the word's tab stop came after it, 116c-post) | ✓ (the word's tooltip: a tap) | none | none (no run) |
| Character select | the three cards (`button`), Back (`button()`, §116) | ✓ | ✓ | ✓ | none | none (no run) |
| Map | frontier nodes (`button`; inert nodes `aria-disabled`), the roster button | ✓ | ✓ 100c1 | ✓ (the boss node's long-press, 97f) | none | chip |
| Pre-turn | the pile + roster buttons, the hand cards (pressable, a toggle), the grant chips, Pass, Fight, the five text sites | ✓ | ✓ 100c2 | ✓ | none | gauges |
| Battle HUD | speed / pause, the four objectives, Fight now, the enemy cards (pressable; an armed pick honoured), the offer's Withdraw (`button()`, key R) and a click on a camp's unit, which presses on | ✓ | ✓ 100c2 (Space = pause); pressing on has none, as no order on a camp does | ✓ (a tap acts; arm Focus then tap) | none (a camp's label on hover is on every camp while paused) | gauges (live) |
| Promotion · Recruit · Reward · Port · Event · Sector cleared | `button()` controls, the recruit cards (pressable), the two swap `<select>`s (`aria-label`) | ✓ | ✓ 100c2 / 100d | ✓ | none | chip (the Event screen too — the spec's §9 question, answered by 96.5) |
| Game over (both variants) | the way out (`button()`: Main menu, or New Run on a page booted by a run dial), Export run; under them the run's seed (the word Seed, a tooltip text site as on the menu, and the number as selectable text); "The fallen": each glyph run with a breakdown is a focusable text site, the table a scroll box | ✓ | ✓ 100d (New Run) · ✓ the table walk, the user's Firefox read 2026-09-18 (every row holds a tab stop, so focus scrolls it) | ✓ (a tap toggles; the table scrolls natively) | none | none (the chip leaves at run end) |
| The cache modal · the roster / picker modal · the sector-map overlay | the 96f shell (✕, Esc, backdrop, the trap + restore), the picker cards (pressable, a toggle) | ✓ | ✓ | ✓ | none | the host's |
| The settings modal (§116) | the 96f shell; a choice's toggles (`button()`, `aria-pressed`), a level's − and + (`button()`) and its slider (a range `<input>` named by `aria-label`), a key per action and Reset to defaults (`button()`; a key waits for a press, and Esc, Enter, Tab or a click calls the wait off), the Palette's two toggles and Reload now (`button()`, disabled while the page is drawn in the palette chosen), the four data buttons (§116h; `button()`: Export everything, Choose file… which opens the browser's file dialog through a file `<input>` that is never shown, Import and reload, Export run; each disabled while it has nothing to do, its row's line saying why), Text size's four toggles (§116k; `button()`, the same choice idiom), Quit to menu during a run | ✓ | ✓ the user's Firefox read 2026-10-04; the data rows, the user's read 2026-10-07; the Text size row, the user's read the same day, a keyboard walk over it not said | ✓ (no hover read; a slider drags natively) | none | the host's |
| The credits panel (§116j) | the 96f shell (✕, Esc, backdrop, the trap + restore); the list is a scroll box with one tab stop, so the keyboard scrolls it on a short window | ✓ | ✓ the user's read 2026-10-07 | ✓ (no hover read; the list scrolls natively) | none | none (no run) |
| The control column (§117.5) | the settings chip (`button()`, §116); under it the screen's own control: the roster button, Leave port (`button()`), or the battle's speed and pause cells (counted in their screens' rows above) | ✓ | built 2026-10-09, the Tab walk unread | ✓ (the speed cells' tooltips: a long-press) | none | none |
| The chrome column | bits (a read), cache chip (`button`), map chip (`button`), the pool bar (a read), the can't-save chip (§116i; a read with a tooltip, a text site with its own tab stop, shown only while the page can't save: its store fails, or it is a second tab with a run on screen) | ✓ | ✓ 100c1 · 100e2; the can't-save chip's tab stop, the user's read 2026-10-07 | ✓ (the can't-save chip's tooltip: a tap) | none | is the chip |

The pins that hold the rows: `tests/ui-tooltips.test.ts` (zero native
`title=`), `tests/ui-focus.test.ts` (every hover twin + the ring),
`src/ui/pressable.test.ts` (the Space rule's premise), and the literal pin's
empty baseline. A new control is a `button()` or a `pressable()` — a
clickable `<div>` is the one shape this rule forbids.

## UI idioms (Round 7 — the reference; SIGNED 2026-09-18, §103)

The shared shapes every UI surface is built from, and the artifact Rounds
8 (Foundations — the menu + settings) and 11 (Onboarding & Feel — the
tutorial) are checked against. A new surface
reaches for these first; a surface that needs something none of them give
is a reason to extend the idiom, not to hand-roll a second one. Each rule
was written at the close of the phase that built it and the number in its
title is that phase (the narrative: the Round 7 WORKLOG §N); §103 read the
whole against the tree and signed it. The code homes are in
ARCHITECTURE's `src/ui/` tree. With "Input accessibility" above, these are
the spec's seven: the color rule + its grey test (98) · the tooltip rule
(97) · the hysteresis class (101 — the spec's word for layout stability)
· the shells (96) · the input rule extended to hover and focus (§Input
accessibility + 100) · the string rule (Strings) · the team-identity
requirement (103).

**Checking a surface against this.** A rule with a pin is held by `npm
test` — a new surface cannot break it quietly. A rule without one is a
READ, and the read is named here so it is the same read every time:

| Rule | Held by | The read (what no test can see) |
|---|---|---|
| Tokens | `tests/ui-tokens.test.ts` | — |
| Screens · Buttons · Chips · Modals | no pin (`src/ui` is eyeball-only, TESTING.md) | does the surface use the shell, or hand-roll one? a modal: Esc = backdrop = ✕, focus returns to the opener |
| The live bar | `src/run/chipRule.test.ts` · `src/ui/lossFx.test.ts` | morale reads ONCE (the checklist's Morale column) |
| Tooltips | `tests/ui-tooltips.test.ts` · `src/ui/tooltip.test.ts` | is any tooltip the SOLE channel for something to act on? |
| Color redundancy | `rarityDisplay.test.ts` · `statusDisplay.test.ts` | **the grey read:** Ctrl+Alt+G, before and after |
| The colourblind palette | `tests/palette-colourblind.test.ts` (the five identity hues 0.130 apart in every view, as hexes and as drawn; the default palette must fail it) | **the eye,** in the palette: a battle, the map, a camp fight. No test sees a hue, and a simulation is not a colour-deficient player's report |
| Team identity | `groundMarks.test.ts` (the shape per identity) | the grey read on a live board, clause 1 |
| Reduced motion | `tests/ui-motion.test.ts` · `motion.test.ts` · `fxRegistry.test.ts` · `TerrainRenderer.test.ts` | Ctrl+Alt+A: does information survive, does anything still sway? |
| Focus | `tests/ui-focus.test.ts` · `src/ui/pressable.test.ts` | the Tab walk in FIREFOX (the pane wraps where Firefox exits) |
| Layout stability | `tests/font-coverage.test.ts` · `tests/ui-tokens.test.ts` (a box that holds text is in rem) | the same-run toggle + the box oracle; step zero is a measurement; `shell/electron/probes/text-scale.js` surveys every screen of a driven run at each text size |
| A cast FLIES | `fxRegistry.test.ts` | how the flight looks |
| The fallen GROUP | `fallenSide.test.ts` · `src/run/fallenStats.test.ts` | size the form on a REAL run |
| The failure plate | `src/failure/rules.test.ts` (what counts, the first failure only, the wait on a lost context) · `tests/failure-boot.test.ts` (the watch listens before the game loads and reaches nothing that can fail it) | the plate over a battle (`?fail=frame`): does anything under it still move, or answer a key? |
| Strings | `tests/i18n-literal-pin.test.ts` · `tests/i18n-ui-keys.test.ts` | — |
| Input accessibility | the four pins under its checklist | a new surface adds its ROW; a clickable `<div>` is the forbidden shape |
| Sound (104) | `src/audio/eventSounds.test.ts` (every bus event is cued or silent WITH A REASON) · `src/audio/AudioPlayer.test.ts` (every key has its file) | **the ear:** no test hears a cue — is it the right sound, at the right loudness, for the moment? a `candidate` row is an open question, not a decision |

**Tokens (96a/96b).** Every color in `ui.css` is a `--color-*` token from
the `:root` block; the palette's names mirror `COLORS` (`src/render/palette.ts`,
the source of truth — a test pins them equal) at the default palette's
hexes, and the rest are neutral role names (the grays by level, the miss
whites). The palette holds every hue with a name: the thirteen of 96a, the
shades the sheet once kept as its own (`--color-amber-hover`), and the
status and empower hues (§116). An alpha tint is
`rgb(from var(--color-x) r g b / a)`, never a literal triplet, so one
token serves every tint and a second palette is one table: it is chosen by
name at boot, before any module reads `COLORS`, and the tokens it changes
are set on the root element over the sheet's, so the Palette setting
applies on reload. A new hue is a palette name first, with a value in each
palette. Every
`font-size` is a `--text-<px>` token authored in rem against the browser's
16px, and a box that holds text is sized in rem too (the chrome column's
plate, the cards, the gauges, the panels' widths), so the Text size setting
(§116k), which sets the root element's font-size as a percentage, grows
the text and its boxes together. What is not text stays in px: gaps,
borders, paddings, the bars, the map's node grid, and the canvas is
untouched. So a larger size needs a larger window, and the setting's row
says so. The pins: zero raw hexes and zero literal font-sizes below
`:root`, and no width or height of 16px or more in px outside a short list
of boxes that hold no text.

**Screens (96c).** A full-viewport DOM screen extends `Screen`: it keeps
its own `show(...)` signature, opens with an explicit `this.hide()`,
builds its root, and `present(el)`s it (the 180ms `screen-fade`); a
screen with its own teardown overrides `hide()` and ends in
`super.hide()`. The HUD is eight independently faded panes, not a Screen.

**Buttons (96d).** `button(label, {className, onClick, tooltip?})` mints
every `<button>` (type · class · label · click; `tooltip` attaches the §97
tooltip with the control's long-press route — never a native `title`); the
audio cue stays in the handler. `.btn--primary` is the walk-on action's look; its two
modifiers name a deliberate delta (`btn--dim` a pass, `btn--exit` the
controls of an end screen, where nothing else can be acted on — the hover
fills it; sector cleared has one, game over two side by side since §114:
the way out (the menu since §116; a new run on a page booted by a run
dial), and the run's journal as a file). The menu's rows are bare `.btn--primary`
in one column of one width, and character select's Back is a pass
(`btn--dim`). A site's POSITION stays on its own class.
Secondary buttons keep their own classes until an idiom for them earns
its place.

**Chips (96e).** A page-lifetime chip is `.chip` (the plate) + its own
class, pulses through `chipPulse`, and mounts into the chrome column
(`createChromeColumn`), whose order is CSS `order` (bits · cache ·
map · pool · can't-save). **A hidden chip collapses** — the ones below move
up; bits never moves, cache never hides, the map chip is always third when
present, the pool chip is display-only, so no click target ever shifts. A chip's modal
or overlay mounts on the page, never in the column. The column passes
clicks through its gaps; the chips take them. The chrome column, top
left, holds the run's state and the map.

**The control column (§117.5).** Controls that are not the run's state
stand in a second column, top right, the chrome column's mirror: the same
top, inset, width and plate. **Its first row is the settings chip**, at
one place on every screen of a run. **Its second row is the one control
the screen that is up owns**, at the column's width: Roster (the map,
before a turn, a recruit), Leave port, and in a battle the speed strip,
five equal cells that share their borders (pause, then the speeds). A
screen with no such control leaves the row empty. The two rows are one
height, taken from the layout and not from a measured chip, and the
sector map's ✕ lies over the first row while the overlay covers both
columns. A button in the second row wears the chip's plate and the
settings chip's hover (`chip control-chip`), whatever it does: Leave port
is the port's way forward and reads as the column's row all the same (the
user's call, 2026-10-09). The pre-turn screen's two pile buttons stay
corner buttons at the bottom, since their words don't fit the column. In
the tree the control column comes after the screens and before the chrome
column, so Tab leaves a screen for Settings, then the screen's control,
then the chips.

**The can't-save chip (116i).** A fact about the page that the player has
to be told and that can arrive at any moment, on any screen, is a chip:
last in the column, so its coming and going moves no other chip, and shown
for exactly as long as the fact holds. The first is `⚠ can't save`, shown
while the store's last write failed or its storage is refused, at boot and
in mid-run alike; it goes again when a write lands. It says the fact in
words and carries the consequence as its tooltip, so it is a text site (a
tab stop, hover, a tap), a read and not a control, in the destructive red
with the glyph and the words as the channels that survive the grey read.
A write that fails is never a dialog and never stops the run. The settings'
own writes show through the same chip. A second tab shows it too, while a
run is on screen there (the user's call, 2026-10-07): that tab's store
saves, but the saved run is the first tab's, so its run is lost with the
tab all the same. Its tooltip gives that reason, and it is not up on that
tab's menu, where the notice says it and a changed setting is kept.

**Modals (96f).** `openModal(mount, opts)` is the one shell: a `panel`
(backdrop › bordered panel › title + ✕) or a `viewport` (an opaque
full-viewport host + a pinned ✕). **Esc, the backdrop and the ✕ are one
gate** (`setDismissable`) — a modal is dismissable or it is not, never
half. `onClose` fires exactly once from any route; all teardown lives
there. The modal takes focus on open, Tab cycles inside it, and focus
returns to the opener on close; `role="dialog"` + `aria-modal` are set.
A modal's sounds are its own (`onCloseClick` is the ✕ only; Esc and the
backdrop are silent). **The settings modal holds the battle behind it**
(§116): while it is open the sim and the pre-battle countdown stand still
(`PlaybackSpeed.hold`, apart from the player's own pause, which is as it
was when the modal closes) and no hotkey fires (`Keybindings.suspend`). A
pause would not do: the countdown runs on real time through one and then
starts the fight. The cache modal and the sector map do neither, as before.

**The live bar (96.5).** Morale reads ONCE per screen: the persistent
chip everywhere except the pre-turn screen and the battle, where the two
full gauges are the read and the chip hides (the column collapses). In
battle the gauges are LIVE, driven by a stream of LOSS EVENTS (the model
beside the chip rule's arithmetic, never a re-derivation): a loss fires
at the moment the rule makes it a fact — a casualties loss at the death,
a survivors loss per standing enemy in an end-of-battle sequence, the
cap surcharge as more end events — and each is an ORB (`●` in the paying
side's hue, sized by the loss) flown from the causing unit's card to the
gauge that pays. The bar reacts on the LANDING: the fill stays the booked
pool and a hatched GHOST grows over its leading edge (`33 (−7) / 40`), the
gauge pulses, the landing cue plays scaled with the loss (gain up, pitch
down), and the view shakes for a loss to YOUR pool at or above a fraction
of the max (whose losses shake it is the Screen shake setting, §116: yours by
default, theirs, both, or off). A breathing NOTCH cut from each fill marks the turn's
bound — the pre-turn "at risk" line's number and its enemy mirror — the
most the ghost can reach on an ordinary turn. When the last orb has
landed, a settle beat, then the ghost COMMITS into the fill and the notch
leaves; the after-turn outro is the longer of the fixed beat and that.
No post-turn screen: Game advances the gate itself, and the next pre-turn
screen carries a one-line "last turn" strip (the result, each side's
fallen as glyphs, the loss). Under reduced motion nothing flies or shakes
— the ghost ticks at the event. Every timing and threshold is a UI
constant; a death's card fades to gray as its orb leaves.

**Tooltips (97).** One component, ONE live element (`attachTooltip(el,
content, {touch})`, src/ui/tooltip.ts), the terminal plate at the small
text size, fixed and out of flow so it never shifts layout: above the
trigger's center, flipped below when the top would clip, clamped to the
viewport with the caret kept on the trigger. Four routes: hover (a short
delay, none inside the warm window after a close), keyboard focus when
`:focus-visible` holds, touch, and the `showTooltip` key (`/`, on the
rebindable registry: it PINS the open one so a pointer can leave, closes
a pinned one, or opens pinned on the focused else hovered trigger). Esc,
pointer-leave (unpinned), focus-out, a pointerdown elsewhere, and a
trigger leaving the document close it; the trigger carries
`aria-describedby` while open. **Touch splits by what the element IS:** a
text site (a number, a chip, a strip) TAP-toggles; a control (a button, a
clickable card or node) LONG-PRESSES, since its tap must keep acting, and
the trailing click is swallowed; text nested inside a control inherits the
control's route. Content is a string or a thunk read at every open (a live
label, a rebound key), rich content is a node; `keyedTooltip(text, key)`
ends a hint in `[key]` in the amber accent; a line break in content is a
line. **A tooltip is never the sole channel for information the player
must act on** (the spec's rule): the compact card reads `LV 5` / `1 POW`
in a persistent hint, the `▲` empower chip carries its key's name beside
the triangles, the boss node's copy is on the map banner. An enemy
card's tooltip leads with the unit's name and, where it has one, its line
of flavour (the full card shows the line too); neither asks the player to
act, and the glyph is the unit's identity on the board. It reads in tiers
(`tieredTooltip`): the name bold, the line dim and italic, the hint smaller
and dim under a rule. A full card's ability name carries the ability's own
line as its tooltip (151e), a text site with a dotted underline: the line
says what the numbers don't, and what the player acts on is in the numbers,
the reach among them with its floor where it has one (`reach 2–3`, the
band the sim fires in). Tab stops on
tooltip-only text live where the player has time to Tab (the pre-turn
screen, the run-end table); in a battle the CARDS are the tab stops
(100c2) and the text inside one stays a hover and key read — the
alternative is ~30 stops per fight, and the compact card's persistent
hint shows the numbers; the tooltip only explains them. The board status pip has NO tooltip — the overlay takes no pointer
events, and the compact card's status row is its read; on a unit with no
card (a camp's), the pip's own symbol is (Color redundancy, below). Zero native
`title=` in `src/ui` + `src/render` (a tripwire test).

**Color redundancy (98).** "Never color alone": anything the player must
act on with few categories carries a SECOND channel beside its hue —
shape, text, count, position or border — so the palette is comfort, not
correctness. **The audit is a desaturated screenshot:** a surface that
survives grey survives every colour-vision deficiency; Ctrl+Alt+G (a dev
key, `src/dev/devKeys.ts`) puts `filter: grayscale(1)` on the root so the
canvas and the DOM desaturate together, and every §98 surface was read
under it before and after. The channels as built: **rarity is a count** —
a fixed-width star run on every full-card header (`★☆☆☆` common →
`★★★★` legendary, its own line, the tier name on a tooltip; the compact
battle card has no room and the battle never acts on rarity). **Map node
STATE is a ring shape** — here = a filled disc, reachable = a double
ring, visited = dashed, locked = dotted, none touching layout — and
**node KIND is named** in a bottom-left legend whose swatches share the
board's own selectors (the key cannot drift from the board); the legend
rides the read-only overlay too. **A DoT number carries its kind** — a
prefix glyph (`~` burn · `‡` bleed · `☠` poison · `+` heal, bare strikes)
and the hue from the status table, so pip, card swatch and floating
number draw from one source. **A status is a symbol** — one character per
status, kept in the status table beside its hue and drawn in that hue over
the board pip, in the card's row and before a DoT's number (`~` burn ·
`‡` bleed · `☠` poison · `+` rejuvenate · `✿` blooming · `*` frozen · `!` panic ·
`⊘` blind · `?` confusion · `@` stunned · `↑` emboldened · `»` inspired ·
`↠` driven · `↓` frailty), so a pip
reads in grey and without a card; a new status picks a symbol no other
holds (`statusDisplay.test.ts`). **Deep water is a surface pattern** — one
static diagonal band per tile in world space across the board and the
apron (the plane stays coplanar with shallow water, §37b); the bands are the
tell, and whether they drift is §99's (below). The five empower hues
satisfy the rule through their TEXT channel (the `▲` chip's name), not a
shape of their own. Team
identity on the board is the ground mark's since §108 (the next paragraph,
as built). Of its two residuals, the panic / blind held tints on the camp /
scenery colours are answered by the mark's shape (clause 3), and a
card-less camp unit's status pip, hue-only until 116g, by the status's
symbol.

**The colourblind palette (116g).** The Palette setting offers one
alternate palette, and its promise is a number, held by
`tests/palette-colourblind.test.ts`: the five hues the board tells its
bodies apart by (yours, the enemy's, a camp's, stone, cracked stone) are
at least 0.130 apart in Oklab, pair by pair, to normal vision and under
simulated protanopia, deuteranopia and tritanopia, as the palette spells
them and as the canvas draws them (its saturation floor moves a near-grey).
0.130 is the default palette's own closest such pair to normal vision. The
default fails that on four pairs: a deuteranope sees your green and a
camp's amber 0.050 apart, which is why the ground mark's shape, and not
the hue, is the team channel in every palette. Three names carry the
promise: yours is a mint, the enemy's a hot pink, and stone a step darker;
amber stays, since it is also the UI's own colour. Beside them, and not
gated, the cyan moves toward blue (the mint landed on it), seven status
and empower hues are re-picked so that no two of a kind sit closer than
0.070 in any view, and the dark and dim shades follow their hues. A
status's promise is not its hue in either palette: it is its symbol and
its name. The palette applies on a reload, which its row offers.

**Team identity on the board — the requirement Round 7.5 must satisfy
(103).** The one place "never color alone" does not hold yet. Both sides
draw from one glyph pool — a camp bandit wears the enemy bandit's glyph,
`spriteColor.ts` — so on the board the hue is the ONLY tell, and the HUD
card is a second channel only for a unit that has one. The rework is done
when all five hold; the channel's SHAPE is that round's decision, this
says what it must do:

1. *The grey read.* Under Ctrl+Alt+G, in a live battle, a player can say
   whose any unit is from the board alone — no card, no hover. This is the
   §98 audit applied to the sprite layer, and it is the acceptance test.
2. *Per instance, for every identity.* The channel belongs to the unit
   instance, never to its archetype or glyph (the same glyph fights on
   both sides), and it separates all FOUR identities the board draws, one
   per team in the sim: yours, the enemy's, a camp member (`'camp'`) and
   scenery (`'scenery'`) — not only the first two.
3. *It survives the held tints.* A held status tint recolours a body for
   its duration, and two of them (panic's amber, blind's stone) ARE other
   identities' hues. The channel reads through any held tint, so it is not
   hue and is nothing a tint can wash out.
4. *Card-less units carry it.* A camp unit has no HUD card (§75h); the
   board is its only surface, so the channel lives on the sprite. (Its
   status pip was the same residual, hue-only until every status got a
   symbol at 116g.)
5. *It does not spend the atlas per team.* The glyph atlas is budgeted
   (`ATLAS_CELL_BUDGET`, 128 cells from 2026-10-31, when 31 were used); a per-team
   copy of each glyph is not the route.

The standing idioms bind it like any surface: render-only, never sim; not
motion alone (99); a channel that is a shape passes the grey read by
construction (the 100 ring's argument).

**As built (§108, spec D5): the ground mark.** Every body has one mark on
the ground under it, drawn by the terrain: a circle under yours, a diamond
under the enemy's, a triangle under an active camp's, and a square plate
under inert scenery (walls, cover, rubble). A contact mark is filled dark
and outlined in the body's colour; a plate is a darker square framed in
the body's colour, and its frame is dashed on a destructible wall or
cover, so that tell, until then a stone hue alone, now has a shape too.
Against the five clauses:

1. *The grey read*, the acceptance test, passed: the user, in a live
   battle at §108's second stop (2026-09-25), "incredibly clear". A shape
   survives the grey filter by construction.
2. *Per instance.* The shape comes from the body's team and camp id
   (`markShapeOf`, pinned in `groundMarks.test.ts`), never from its glyph
   or archetype, so a camp bandit and an enemy bandit wear different
   marks, and all four identities have one.
3. *Held tints.* The identity is the shape. The outline's colour is
   `spriteColorForUnit` (team, archetype, camp), which no held tint writes.
4. *Card-less units.* A camp unit's triangle is on the board.
5. *No atlas cost.* The marks are shader shapes; no glyph cell is spent.

A mark fades with its glyph: out with a death, in with a reinforcement.
It stays on the ground when its glyph lifts or hops (the next paragraph).

**Elevation on the board — the requirement a lifted unit must satisfy
(§108, spec D6; signed 2026-09-25).** No unit leaves the ground yet. Round 20's flyer is the
first consumer, and until then the explorer's posed flyer (`pose-flyer`)
is the proof.

1. A lifted unit's glyph rises camera-up, which under the projection is
   screen-up (the lean pin, `tests/board/cameraFit.test.ts`). Its ground mark stays on
   its tile.
2. The gap between glyph and mark is the read. The lift must say
   "elevated" without landing the glyph on a neighbour's: at yaw 45, no
   more than about 15 % of any neighbour's ink covered (13 % measured at a
   lift of 0.45, §106a).
3. The mark alone says which tile.
4. It passes the grey read, because the mark is a shape.

Terrain height is not elevation. A unit on a higher tile stands on its
top, and a move between heights keeps its anchor at or above the surface
it is over (§81c2's profile). A standing glyph is depth-tested upright, so
no terrain behind it cuts into it (gotcha #139). A diagonal move past a
higher corner does not hop over it: at §108's stop 2 the hop fired on a
third of diagonals, mostly by a few pixels, for one case's gain (the
squeeze between two higher side tiles, where upright depth still hides a
little). The movement polish reopens the question once, together with
smoothing the step's vertical motion (TODO).

**Reduced motion (99).** ONE gate, `reducedMotion()` in
src/render/motion.ts — the OS `prefers-reduced-motion` query or an
override (the Motion setting, §116; Ctrl+Alt+A cycles it dev-only) —
stamped on the root as `data-motion="reduced"`, so the stylesheet and
the JS read the same answer; never a `@media` block (a setting could not
flip one). The rule for what goes: **vestibular and decorative motion
stops, information stays.** In the sheet every `animation:` has its
reduced twin under the attribute (a pin fails a new keyframe that lacks
one): an animation something waits on keeps its duration and only fades
(the hitsplat, the exit ghost — a bare `none` never ends and leaks
them); pure-motion one-shots and the infinite pulses go to `none`; a
pulse that means something keeps its colour flash without the movement
(the pile chips). In the fx registry the resolver strips `shake`,
`burst`, `sparkle` and the board's `ring` and keeps sound, the hitsplat, the held tint and
the projectile / tracer / shove that show WHO hits WHOM. The view shake
and the orb flight are lossFx's own checks of the same gate. The shader
clock HOLDS under the gate (BattleScene's one `advanceShaderTime` site),
so the fire flicker, the healing shimmer, the mist and deep water's
band drift stand still with no shader branch — the diorama goes still
and the units are the only things that move. Deep water DRIFTS for
motion-on players (0.6 rad/s along its diagonal, the same constant in
both shaders, pinned equal): the static bands are the tell, the drift is
the flair. A new motion picks its reduced form when it is authored; the
pins are the forgetful-path guard.

**Focus (100).** The focus state IS the hover state, plus ONE ring. Every
`X:hover` rule in `ui.css` carries `X:focus-visible` in the same selector
list (a pin fails a hover rule without its twin), and one zero-specificity
ring — `:where(button, select, input, [role='button'], [tabindex='0'])
:focus-visible`, 2px solid WHITE at a 2px offset — paints on every control
under keyboard focus only (a click or a tap never shows it; a text field
is the exception, ringed on a click too, since typing follows). White because
it is nobody's state hue (amber is hover, blue is frontier / selection,
green is active), and a ring is a shape, so the 98a grey read passes by
construction. A control whose own `outline` means something (98c's frontier
double ring, the enemy card's hover outline) outranks the ring by design;
the map node's ring rides `box-shadow` instead. `outline: none` is legal on
CONTAINERS only (the 96f modals, the screen root a `Screen` focuses on
present) — never on a control. Controls: a real `<button>` (`button()`, or
inline with `type="button"`), or `pressable()` for one that carries
interactive children; a toggle mirrors its selected class as
`aria-pressed`; an inert one is `aria-disabled` + out of the Tab order.

**Fields (116).** A text field is a native `<input>` named by the word
beside it (`aria-labelledby`). Where the field needs explaining, the word
is a §97 text site and the explanation is its tooltip, with a dotted
underline to say it has one: a line of explanation under the field read as
clutter on the menu (the user's read, 116c-post), and the placeholder
already says what an empty field does, so the tooltip is not the only
channel. Its text is
cleaned as it is typed, so a field has no refused state and nothing appears
under it to say so (the seed field keeps digits; `cleanSeedText`). The ring
covers it, the hover twin is its border, and a key typed in it fires no
hotkey (`isTextEntry`, with the key rules in `Keybindings.ts`). Enter in a
field is the action the field feeds. The first is the menu's seed field.
What a field takes is shown elsewhere in the form the field takes it: a
run's end screen shows its seed under the same word, as text to select.
**A settings row** is a name on the left, with one line under it where the
name alone doesn't say what the row does, and its control on the right. A
CHOICE is a group of toggles (`role="group"`, named for its row), the
chosen one FILLED and mirrored as `aria-pressed`: a fill survives the grey
read, where a green border among amber ones would not. A LEVEL is a native
range `<input>` named by `aria-label`, with a − and a + beside it so every
value is a click away, and its value in a readout of fixed width (the
widest live form, `100%`). A control writes its setting as it changes, the
setting reaches what it sets through `connectSettings`, and a level plays
the click when a move ends, so the new loudness is heard. A KEY is a
button of fixed width that shows an action's key; a click makes it wait,
filled amber and reading "Press a key…", and the next key pressed is the
action's. A key another action holds swaps places with it, and a line
under the rows says what the last change did, since a swap moves a row the
player didn't click. The key rows sit in two columns where the panel has
room, so both rows of a swap are in view. The PALETTE is the one choice
that waits: a palette is chosen as the page boots, so its row stores the
choice and a second row, Apply palette, offers the reload and says what a
reload costs a run in progress; its button is disabled while there is
nothing to apply, and its line keeps two lines' height so no row under it
moves. TEXT SIZE (116k) waits too, for the modal to close: the choice is
stored as it is made and drawn when settings close, since drawn at once it
would re-lay the modal under the pointer that chose it (Layout stability,
below); its line says so. Its four sizes (100, 110, 125 and 150 %) are
the ones the survey measured on every screen. A DATA row (116h) is an
action, not a setting: its control is one
button, and its line says what the button hands over or, while the button
is disabled, why (nothing stored to export, no run ended yet). IMPORT is
the second thing that waits, and it follows the palette: a first row picks
a backup file through the browser's own dialog, and a second, Chosen file,
says what was picked and what importing it costs (everything saved here is
replaced, a run in progress included, and the game reloads) and holds the
button that does it, live only for a file that reads as a backup. A file
that doesn't is refused in that line, with nothing changed; the line keeps
three lines' height. The rows live in the settings modal, a section per
kind.

**A picker under a card (117e).** A choice that belongs to one card of
several sits under that card, since the card is a button and holds no
control of its own: a stepper (− · the value's name · +, the steps in the
settings' step look) and one line under it saying what the value means.
The picker's slot is under every card from the first visit, reserved
while that card has nothing to pick, and it holds a line for every value
in one grid cell. So no card moves when a picker appears, and nothing
moves as a value is stepped (Layout stability, below). A step with
nowhere to go is inert (`aria-disabled`, dimmed, out of the Tab order)
and keeps its box. The name is a §97 text site, and its tooltip carries
the finer grain. A click on the card acts at its own picker's value. The
first is character select's Escalation picker, whose tooltip lists the
levels in effect and says how the next is opened. Character select is
also the first screen whose column SCROLLS where the window is too short
for it (two rows of cards at the largest text size on a 720p window): the
column is centred by auto margins, so it then starts at the top, where
`justify-content: center` would put both of its ends off the page.

**Layout stability (101).** A control must not move across its own click.
(The spec and the older notes call this "the hysteresis class" / "the
Y-coordinate hysteresis"; the tooltip is its first member — fixed and out
of flow, so opening one never shifts the page.) The class has three
mechanisms and `tabular-nums` is none of them (the vendored faces are
monospace and the drawn face has no digits; it stays on `html, body` as a
belt for a future face):

1. *A fallback glyph grows the line box.* Every non-ASCII codepoint the UI
   can render is inside the SHIPPED subset of a SHIPPED face — JetBrains
   Mono, then DejaVu Sans Mono, the ONE fallback, then our drawn face,
   ASCIIbattler Glyphs, at Private Use Area code points neither of the
   others maps (`FACES` / `FONT_STACK`, `src/render/fontSubset.ts`); an OS
   fallback is never the plan. A face after the primary must fit INSIDE
   the primary's line (ascent, descent and normal line ≤ the primary's in
   hhea, OS/2 typo and OS/2 win), and a vendored fallback keeps its cell;
   a drawn glyph may be wider, as the radicals need. Both rules are pins in `tests/font-coverage.test.ts`; a glyph
   the primary draws wrong goes in `PRIMARY_EXCLUDES` (gotcha #136). No
   global `line-height` — browsers round `normal` per font-size, a
   multiplier does not.
2. *A value grows by a character.* Reserve the WIDEST LIVE FORM: a fixed
   plate (`--chip-w`), `min-width: Nch` right-aligned (the gauge value), or
   `space-between` with the value pinned to the far edge. Whatever follows
   an element's bottom edge for its life re-measures instead (the battle
   countdown: a `ResizeObserver` + the window `resize`).
3. *A block comes and goes above a click target* — worst on a centered
   column, where a removed child re-centers everything. **The reservation
   idiom:** the block keeps its slot and hides by `visibility`
   (`reserveSlot()`, `.is-reserved`), carrying its REAL content so the slot
   is sized by construction; **a state badge wears the box of the button it
   replaces** (`.reward-taken`, `.port-sold` — same font-size, vertical
   padding, border width); alternatives share ONE grid cell so the tallest
   sizes it (the Event pages, `.event-stack`); a resolved list row the
   player will click BELOW stays, dimmed (the Reward ledger); a panel whose
   body is a list the player deletes from is TOP-ANCHORED, not centered
   (the cache modal). Never a measured `min-height`. A reserved element is
   out of hit-testing and the Tab order by itself, but a hand-rolled focus
   walk must skip `.is-reserved` (the modal trap does).

Deliberately NOT reserved: a disclosure that opens UNDER its trigger, a
whole card row wrapping, the promotion delta chip (a slot would spoil which
stats grow), and a list row leaving from under the pointer that removed it
(Sell, Discard, a fired packet chip — repeat-click-to-clear is the
gesture). The two swap `<select>`s keep `aria-label`: a visible `<label>`
would wrap the row. The proof shape is the same-run toggle + the box
oracle, and step zero is a MEASUREMENT — three of five steps shrank at it.

**The smallest window, and room for the columns (§117.5).** The smallest
window the game supports is 1280×720, and the itch embed is that size.
The bar there: at the default text size and at 125 %, nothing off the
page and no chip over a line of text; at 150 %, nothing out of reach (the
two columns do sit over the outer cards of a recruit there, and the
battle's banner is cut short; a rework is in TODO). Three rules hold it,
and none of them moves a box at the default size. *A screen's centred
body keeps to the room between the two columns:* its width has
`calc(100vw - 2 * var(--column-side))` as a ceiling (the event's and the
port's bodies), `--column-side` being what a column takes of its side:
its inset, its width and a gutter. *The battle's top row is one grid*
(`.hud-top`: the hop chip, the banner, a spacer): the banner is centred on
the page while the hop chip fits beside it, stands right of centre when
it doesn't, and is cut with an ellipsis after that, so the two never
overlap; the enemy pane under them drops as the text grows, to stay below
the hop chip. *A screen that is one centred column scrolls when it is
taller than the page* (`justify-content: safe center`, or auto margins,
with `overflow-y: auto`): the pre-turn screen, character select and the
promotion screen do. A plainly centred column puts both its ends off the
page, out of reach.

**The loading line (§117.5).** The page says something from its first
paint: `Loading…`, static text in `index.html`, centred in the chrome's
amber, stands through the script's download and the atlas's build and
comes down in the task that mounts the first screen, so no frame shows
both. It has no background of its own. Where no script runs, a second
line says that the game needs JavaScript. A boot that fails takes the
line down as the failure plate goes up.

**The failure plate (§117.5).** A page that has failed says so, once, and
stops. The plate is the modal shell, not dismissable, over every other
surface: a title and a sentence for the kind of failure, the error's own
text, the build's ID, and Reload, which holds focus and is the one
control. The error's text and the ID can be selected, for a report.
Three things bring it. *A boot that throws:* no WebGL context, a font
file that didn't load, a module that throws as it loads; where the page
can make no WebGL 2 context at all, the sentence says that and what may
fix it. *Anything thrown once the game runs:* an uncaught error, or a
rejected promise whose reason is an Error and not a `DOMException` (the
browser refusing something at the page's edge, which the game outlives).
*A WebGL context that is lost and stays lost* for four seconds with the
page in view; a context that comes back sooner is restored by three.js
and nothing is said. Over a running game the plate is never a plate over
play: before it goes up the loop stops with its last frame on the canvas,
no key reaches anything under it, and no command is applied or saved
again, because a failure can leave a run half-changed and the next
autosave would write that over the last good save. Only the first
failure speaks. Two reports are not failures and bring nothing: an
`error` event with no thrown value (how a browser reports a
ResizeObserver that could not finish in a frame, and the HUD has an
observer) and one from a file of another origin (an extension's script). A script that never ran at all
(a failed download, a browser too old to parse it) can put up no plate,
since the plate is in that script. The loading line says it instead: a
few lines of classic script in the head of `index.html`, in syntax an old
browser parses, hear the script's file fail, an uncaught error by the
plate's own two exceptions, and a browser with no module scripts, and
change the line's words to "ASCIIbattler couldn't load. Reloading the
page may fix it; otherwise try another browser." The rules are `src/failure/rules.ts`; on a DEV page
`?fail=webgl`, `font`, `frame` or `context` plants each.

**A cast that lands at range FLIES (102).** An effect that appears on a
cell away from its caster says whose it is by travelling there: a
projectile on the ability's `release` boundary, its flight the `travel`
phase (the renderer reads the caster's live phase — one clock with the
sim). `travel` is real ticks, carved out of the windup so the impact tick
does not move; a 0-length travel lands the glyph AFTER its burst, so
"launches a projectile ⇒ has travel time" is a catalog-walking pin
(`fxRegistry.test.ts`). One fx key per ability, so a look can change
without touching config. A timeline is SIM config: a carve is proven
byte-identical against a pinned baseline, with a control that fails.

**A list of the fallen GROUPS (102).** One glyph per fallen fits a single
turn (the pre-turn strip); an encounter is many waves and a run is many
encounters, so anything wider groups by archetype (`M×22 a×13`) and puts
the finer grain — per turn, per group — in the tooltip. The cell is ONE
helper for every surface (`fallenSide.ts`): the side in words, the hue
second. The run-end body ("The fallen", both GameOverScreen variants)
words itself as what the ledger records — deaths — never as "the
fights"; its table scrolls inside its own box and the New Run button
does not move (the §101 rule on a list of unknown length).

**Strings.** Anything a shell or factory carries goes through `t()` at
the touch that rewrites the line (the touch-once rule for a shell phase,
§96 kickoff decision C); glyph prefixes and suffixes (`◈ ▤ ◎ ▸ ⚠ ✕`) stay
outside the locale value. Since 100e the literal baseline is EMPTY: every
presentation file is at zero and the pin's absent-means-zero clause holds
the whole layer; a dev console line takes `// i18n-ok`, never a key.

## Determinism

A single seeded RNG instance is threaded through everything that involves randomness: map generation, unit stat rolls, recruitment offers, target tie-breaking. The same seed produces the same run, byte-for-byte. This is non-negotiable from day one — it makes replays, bug reports, and shareable seeds trivial to add later, and it keeps "deterministic spectacle" actually deterministic.

The RNG is *not* shared with anything visual (post-process noise, shader randomness) — those can use whatever they want, since they don't affect simulation state.

## Action timing — the phase system (F2)

Combat actions separate **logical timing** (deterministic, counted in ticks — the sim owns it, authoritative) from **presentation timing** (animation, in seconds — the renderer owns it, free to lead or lag). Each action declares an ordered **phase timeline** — `windup → release → travel → impact → recovery`, all optional / zero-length — and the effect lands on the `impact` phase, not at cast. `World.tick` emits a transient `action:phase` event at every boundary that begins on a tick; the renderer schedules VFX/SFX against it (a projectile launches on `release`, the hitsplat lands on `impact`) without ever driving simulation state. The "locked target died before the effect lands" case is a declared per-action **`OrphanPolicy`** (`commit-at-cast` / `fizzle` / `ground-target`), so elaborate multi-phase attacks become *data*, not new event plumbing.

This is the *timing substrate* for abilities — deliberately **not** a generic status-effect system. Cross-unit persistent buffs/debuffs are a different axis, deferred until a concrete consumer reveals its shape (see [ROADMAP.md](ROADMAP.md)).

## Out of scope (post-MVP backlog)

Captured here so we can confidently say "not now" during the jam without losing the idea:

- ~~Shop and economy (gold, buying units, rerolls)~~ ✅ BUILT as Cluster 3 (§47→52): bits for currency, packets and the cache, and ports that sell units (§50)
- Unit synergies and traits — kept out at Cluster 4's kickoff: the daemons are the synergy channel
- ~~Rest, elite, shop, event node types~~ ✅ ALL BUILT (rest G3; elite W2; port §50; event §74 — see "Events" under Run structure).
- ~~Boss encounters at hop ends~~ ✅ BUILT (the terminal boss node, G3; W1 gave it an authored `stages`-grammar encounter)
- ~~Larger units (2×2 or 2×1 footprints)~~ ✅ BUILT for N×N (§39); no unit is 2×1
- ~~High-level player commands during battle (focus-fire, avoid area, etc.)~~ ✅ BUILT as the objective, a tile or an enemy for the player's team to steer by (J1, typed in O); no "avoid area"
- ~~Audio and SFX~~ ✅ BUILT (B6 wired sounds to the bus; §104's registry gives every event a sound or a silent reason)
- ~~Save/load and persistence~~ ✅ BUILT (§113 the store; §115 the autosave and Continue — see "Saving" under Run structure)
- Camera rotation and larger maps — the view is fixed (Round 7.5's ortho, pitch 45, yaw 45) and the board is 12×12
- ~~Line-of-sight for ranged units~~ ✅ BUILT (Phase C, `src/sim/LineOfSight.ts`)
- ~~Terrain affecting movement or combat~~ ✅ BUILT (Phase C's walls and cost-aware paths; half cover)
- ~~Status effects and abilities beyond basic attacks~~ ✅ BUILT (abilities E to GP, statuses K; Cluster 1's effect abilities)
- ~~Replay system~~ ✅ BUILT for a whole run (§114: the run journal replays headless, `npm run replay`, and as a clip, `npm run record -- --journal`)
