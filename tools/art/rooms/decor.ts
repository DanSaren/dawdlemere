/**
 * What stands about in each place, and it is little: a few things that belong
 * there, near the edges, and open ground in the middle. Written as name, and where, in units. A thing moves
 * over a little by itself when somebody has to walk or stand there.
 */
export type Decor = readonly [name: string, x: number, y: number];
const d = (list: string): Decor[] =>
  list
    .trim()
    .split(/\s*;\s*/)
    .filter(Boolean)
    .map((entry) => {
      const [name, x, y] = entry.trim().split(/\s+/) as [string, string, string];
      return [name, Number(x), Number(y)] as const;
    });

export const DECOR: Record<string, readonly Decor[]> = {
  // Nothing here that the player has not built.
  village: [],
  workshop: d(`toolrack 76 25; toolrack 166 25; logs 26 108; barrel 212 104`),
  farm: d(`fence 52 32; fence 76 32; fence 100 32; fence 124 32; fence 148 32; fence 172 32; fence 196 32; scarecrow 22 78; hay 222 60`),

  // ---- The Buttermeads: tidy country.
  'field-1': d(`fence 98 122; fence 122 122; signpost 212 104; lilies 196 150`),
  'field-2': d(`hay 40 64; hay 58 66; signpost 146 60`),
  'field-3': d(`boat 66 40; lilies 40 24; signpost 206 88`),
  'work-1': d(`logs 20 62; chopblock 100 50; cart 208 68`),
  'hall-1': d(`barrel 62 44; barrel 76 45; candles 176 42; web 14 30`),
  'lair-1': d(`banner 88 25; banner 150 25; candles 80 40; candles 160 40`),

  // ---- Tanglewood: the forest takes things back.
  'field-4': d(`fallen 172 36; deadlantern 116 52; toadstools 40 118`),
  'field-5': d(`lilies 30 74; deadlantern 118 110; fallen 196 72`),
  'field-6': d(`deadlantern 116 60; roots 176 132; cairn 28 54`),
  'work-2': d(`logs 24 66; chopblock 100 52; cart 214 72`),
  'hall-2': d(`roots 60 40; candles 176 42; toadstools 28 40`),
  'lair-2': d(`web 14 30; web 206 32; candles 80 40; candles 160 40`),

  // ---- Kettle Hills: the ground is still warm.
  'field-7': d(`vent 60 40; vent 200 60; kettle 104 52; signpost 26 60`),
  'field-8': d(`vent 118 44; vent 80 122; cairn 204 100`),
  'field-9': d(`vent 30 92; cairn 190 60; oldskull 160 128`),
  'work-3': d(`logs 24 60; chopblock 90 48; cart 204 72; vent 150 122`),
  'hall-3': d(`chain 90 27; chain 150 27; cart 60 46; crystals 190 44`),
  'lair-3': d(`chain 60 27; chain 180 27; crystals 26 78; crystals 214 78`),

  // ---- The Sunken Quarter: a town, up to its windows.
  'field-10': d(`arch 60 96; lamppost 124 58; lilies 60 110`),
  'field-11': d(`arch 190 58; lamppost 104 60; lilies 40 146`),
  'field-12': d(`lamppost 104 72; lamppost 140 72; arch 176 132; lilies 200 150`),
  'work-4': d(`logs 100 40; cart 214 66; boat 40 62; lilies 30 110`),
  'hall-4': d(`chain 60 27; chain 180 27; candles 104 42; rubble 200 132`),
  'lair-4': d(`chain 80 27; chain 156 27; candles 40 42; candles 200 42`),

  // ---- Bellfrost: everything stopped in the middle of something.
  'field-13': d(`lamppost 134 58; signpost 100 120; snowman 60 44`),
  'field-14': d(`frozenbell 60 48; lamppost 120 120; cairn 176 48`),
  'field-15': d(`lamppost 98 68; lamppost 142 68; frozenbell 80 58; frozenbell 170 130`),
  'work-5': d(`logs 24 62; chopblock 90 50; cart 214 66; frozenbell 160 124`),
  'hall-5': d(`banner 40 25; banner 206 25; candles 96 40; frozenbell 200 60`),
  'lair-5': d(`rope 100 27; rope 146 27; banner 40 25; banner 204 25; frozenbell 30 104; frozenbell 208 104`),
};
