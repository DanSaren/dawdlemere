# How Dawdlemere is put together

```
src/core       random numbers, number formats, a very small page helper
src/game       the rules: no screen, no clock, no browser
  content/     what there is: creatures, places, gear, buildings, secrets, errands (plain data)
  systems/     what happens: combat, work, farm, magic, loot, finds, deeds, trade
  state.ts     everything that is saved
  derive.ts    everything that follows from it
  game.ts      one tick of a tenth of a second, and the commands
src/scene      the picture: listens to the game and draws it
src/audio      sounds and music, made on the spot
src/ui         the page: stage, HUD, log and one file per panel
src/platform   saving, settings, the desktop window, working offline
src-tauri      the desktop app around the page
tools/art      every picture in the game, as code
e2e, tests     tests in a real browser, tests of the rules
```

Dependencies point one way: `ui` and `scene` know `game`, and `game` knows neither. The game tells the world what
happened through events (`src/game/events.ts`); words, pictures and sounds each make of them what they like.

There are no runtime dependencies. Please keep it that way.

## Checks

```sh
npm run check      # style, types and rules: a few seconds
npm run build && npm run e2e          # in a real browser; add part names to run only some
npm run balance -- 48 6 1             # plays 48 hours, looking in 6 times an hour, with seed 1
```

`balance` plays with a blade, or with a staff when `mage` is added as a fourth word. `node tools/duel.ts` sets knight,
ranger and mage against every region with gear of the same tier: use it after touching anything about fighting.

`balance` prints when each guardian falls and how strong the hero is by then. Run it with several seeds after
changing any number.

## Adding things

**A creature or place.** Add the field to `REGIONS` in `src/game/content/world.ts`. Draw the creature and its curio in
`tools/art/sprites/`, give its elite some colours in `elites.ts`, draw its place as a small text map in
`tools/art/rooms/maps.ts`, and give it a spot in `tools/art/world.ts`. Then `npm run art`.
On the map, whatever can be pressed stands on a round base and nothing else does; keep the ground under it quiet.
`npm run e2e -- chart` fails if two places get in each other's way.

**Gear, a legendary piece, an enchantment.** `src/game/content/items.ts` and `enchants.ts`. A bonus to a figure is data
only. Anything cleverer is one entry in `PERKS` and one line where it takes effect.

**A tier.** `src/game/content/tiers.ts` holds the levels and the rule for how fast work goes stale. Every list in
`materials.ts` needs a name for it, and `METALS` in `tools/art/palette.ts` a colour.

**A spell.** `src/game/content/spells.ts` has the names and effects, `tools/art/sprites/spells.ts` paints what flies and
what happens where it lands, and `src/scene/spells.ts` says how it gets there. Colours of the staff are in `GLOWS`.

**An art.** What each weapon can do is in `src/game/content/abilities.ts`, its sign in `tools/art/sprites/arts.ts`, and
how it looks in `src/scene/arts.ts`: one method for each, named after weapon and slot.

**A milestone.** What a skill teaches along the way is one entry in `src/game/content/talents.ts`: a level between two
tiers, a name, a line and a sign from the atlas. A bonus to a figure is data (`gives`); anything cleverer is one line
where it takes effect. A sign nothing else has goes into `tools/art/sprites/knacks.ts`. Never move one to a higher level:
somebody has it already.

**A bag.** `src/game/content/bags.ts`: what it is given for, and where that is done. Its picture is in `knacks.ts` too.

**A building or a wish.** `src/game/content/village.ts`, plus a drawing in `tools/art/sprites/village.ts`.

**A secret.** A spot, a song or a deed: `src/game/content/secrets.ts`. Spots stand where a room has an `A`. Deeds are
noticed in `src/game/systems/deeds.ts`, which sees every event and the few gestures the page reports.

**An errand.** One entry in `src/game/content/quests.ts`. Add new ones at the end: a save remembers its place by number.

**Something new to save.** Add it to `newState()`. Older saves are filled up with what they lack
(`src/platform/save.ts`).

## Pictures

`npm run art` paints the atlas, all rooms, the frames and the icons into `src/assets` and `public`. The results are
part of the repository, so nobody needs this step just to build the game.

```sh
npm run art -- sheet look.png '^pet-'       # sprites whose name matches, enlarged
npm run art -- rooms look.png '^field-1$'   # rooms, enlarged
npm run art -- world look.png               # the map with its marks
node tools/art/compare.ts look.png '^capling$' 4   # the drawing next to its coarse self
node tools/art/dress.ts look.png 3 hero-chop plate@2/helm@2 robe@4/hat@4   # the hero in some gear, frame by frame
```

Everything is drawn in units with the brushes of `tools/art/surface.ts`, at two pixels to a unit. Signs that the page
shows at half size are drawn once more at one pixel to a unit. So keep to the brushes, and wrap things that only a fine
picture has room for in `detail`. `shade` gives a surface its material; the materials are in `texture.ts`.

One palette, light from the upper left, outlines in a dark shade of the thing itself, upright eyes with a glint. A ramp
has five colours and four steps in between, and shading never leaves its ramp: that is what keeps colours clean.
Always look at the result at full size.

**Rooms** are painted from the text maps in `rooms/maps.ts`. What stands about in them is placed in `rooms/decor.ts`:
three or four things that belong there and no more, and in the village nothing at all, because that is the player's. A
little grass and stone strews itself (`rooms/strew.ts`). Props move out of the way of anybody who has to walk or work
there. `SUN` and `SHADES` in `rooms/paint.ts` say where the light comes from and what colour it has. The game lights
everybody with the same numbers, so never paint a shadow into a sprite.

**The hero** is a set of joints. `sprites/poses.ts` has the places of head, hands and feet for every frame,
`sprites/outfit.ts` paints each piece of gear on them, one layer at a time, and `src/scene/look.ts` lays the layers worn
over each other. A new pose is dressed at once, and new gear moves at once. How long each frame lasts, and when the tool
lands, is in `SCORES` in `src/scene/motion.ts`; how each creature carries itself is in `GAITS`. How
it thinks and runs is in `src/scene/creature.ts`; the browser test `chase` measures that whoever bites is there to bite.

## Releasing

Write the section for the new version in `CHANGELOG.md`, commit, then:

```sh
tools/release.sh 1.2.0
```

GitHub Actions builds the Windows installer, the Linux packages and the web version, starts each of them once, and
publishes the release. Running the _release_ workflow by hand only builds, so packages can be tried first.
Every push to `main` that passes the checks updates the web version.
