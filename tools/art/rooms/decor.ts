/**
 * What stands about in each place: name, and where, in units. A thing moves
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
  // Somebody does the washing, somebody else watches from the bench.
  village: d(`well 143 104; lamppost 50 84; lamppost 191 86; lamppost 84 140; bench 60 138; cat 42 139; laundry 206 139; boat 158 153;
    mooring 133 150; signpost 104 139; barrel 98 58; rainbarrel 146 59; logs 193 60; hay 49 110; barrow 97 110; flowerpots 192 112; birdhouse 9 104;
    lilies 40 153; buoy 206 154; bucket 158 60; flowerpots 48 59; crow 34 128`),
  workshop:
    d(`toolrack 76 25; toolrack 166 25; broom 30 58; papers 152 66; cat 148 104; bucket 144 44; logs 26 108; barrel 212 104; straw 60 128; barrel 200 58;
    chopblock 40 122; papers 92 60; cushion 176 120; candles 204 116; cat 22 134; web 14 30`),
  farm: d(`fence 52 32; fence 76 32; fence 100 32; fencegap 124 32; fence 148 32; fence 172 32; fence 196 32; crow 78 22; scarecrow 128 60; barrow 26 112;
    hay 26 74; hay 36 78; molehill 80 112; mole 128 114; basket 176 112; bucket 80 66; signpost 226 78; rainbarrel 22 44; fence 60 150; fence 84 150; fencegap 108 150; apples 214 46;
    birdhouse 216 116; chopblock 176 62`),

  // A picnic, one apple short.
  'field-1':
    d(`blanket 112 36; pie 104 35; basket 124 33; birdhouse 214 48; fence 98 122; fence 122 122; fencegap 146 122; signpost 212 104; molehill 56 136; apples 56 30; apples 28 132;
    lilies 196 150; mooring 168 138; crow 100 110; toadstools 150 30`),
  'field-2': d(
    `scarecrow 32 92; crow 36 60; crow 46 112; crow 204 90; fence 84 142; fence 108 142; fence 60 142; cairn 200 40; hay 202 128; barrow 30 122; signpost 104 38; chopblock 40 134; logs 206 114; apples 150 138; thistle 90 100; bench 200 64`,
  ),
  'field-3': d(
    `boat 66 40; mooring 90 50; lilies 40 24; buoy 88 20; bucket 100 42; fence 72 142; fence 96 142; fencegap 120 142; signpost 206 88; bench 150 30; basket 166 29; frog 34 58; birdhouse 216 104; apples 200 124; flowerpots 100 128; lilies 80 60`,
  ),
  'work-1': d(
    `logs 52 46; chopblock 76 46; bucket 24 116; boat 52 146; mooring 74 134; barrow 150 58; cart 208 68; lilies 14 140; rubble 170 52; birdhouse 40 78; bench 100 62; basket 116 61; fence 190 112; apples 90 36`,
  ),
  'hall-1': d(
    `web 14 30; barrel 62 44; straw 150 60; apples 188 60; bones 60 128; candles 46 44; broken 200 110; bucket 176 44; broom 210 78; hay 24 112; rope 192 26; papers 96 132; molehill 214 134; cushion 30 72`,
  ),
  'lair-1': d(
    `banner 88 25; banner 150 25; candles 80 40; candles 160 40; apples 40 70; straw 200 74; barrel 24 100; barrel 216 100; bones 60 136; broken 176 138; web 14 30; hay 28 118; cushion 26 60; pie 206 118`,
  ),

  // ---- Tanglewood: things grow over whatever is left behind.
  'field-4': d(
    `fallen 172 36; fern 40 118; fern 186 122; toadstools 60 46; web 34 34; deadlantern 116 52; roots 58 60; fern 100 40; oldskull 200 60; birdhouse 200 82; toadstools 150 118; signpost 22 60; roots 200 128; fern 66 126; twigs 130 36; frog 90 126`,
  ),
  'field-5': d(
    `lilies 30 74; lilies 64 104; mooring 82 80; frog 78 62; fern 120 36; deadlantern 118 110; fallen 196 72; toadstools 208 60; fern 30 134; boat 40 92; roots 170 32; web 170 34; fern 214 126; toadstools 60 134; oldskull 140 132`,
  ),
  'field-6': d(
    `fallen 56 58; deadlantern 116 60; toadstools 214 58; fern 26 90; roots 130 40; fern 176 132; web 100 34; fern 96 32; signpost 206 74; cairn 28 54; toadstools 130 130; roots 60 138; birdhouse 200 132; twigs 150 44; fern 214 40; crow 150 60`,
  ),
  'work-2': d(
    `logs 60 44; chopblock 88 48; fern 24 64; fallen 40 86; cart 214 72; deadlantern 128 56; rubble 170 54; mooring 92 136; frog 80 122; boat 40 150; fern 196 110; toadstools 120 128; bucket 20 112; web 14 34; roots 130 40; lilies 70 146`,
  ),
  'hall-2': d(
    `web 14 30; roots 60 40; roots 190 140; toadstools 200 60; chain 90 27; chain 150 27; candles 100 40; straw 170 126; fern 30 110; broken 60 70; papers 150 60; crystals 212 44; bones 96 134; toadstools 28 40; cushion 176 44`,
  ),
  'lair-2': d(
    `web 14 30; web 60 32; web 170 32; basket 60 60; basket 180 62; laundry 60 48; laundry 180 48; candles 100 40; candles 144 40; bones 60 138; cushion 200 118; straw 40 116; papers 176 138; chain 28 27; chain 212 27; roots 120 142`,
  ),

  // ---- Kettle Hills: nobody remembers how the kettles got here.
  'field-7': d(
    `kettle 104 52; vent 60 40; cairn 70 40; thistle 120 124; oldskull 90 130; vent 200 60; kettle 214 116; cart 60 62; signpost 26 60; thistle 196 38; rubble 150 44; crow 200 44; cairn 130 142; thistle 30 128; logs 84 116; vent 140 60`,
  ),
  'field-8': d(
    `vent 118 44; kettle 120 58; cairn 204 100; thistle 60 136; vent 170 62; rubble 60 38; oldskull 170 136; bench 96 128; thistle 214 62; kettle 36 122; crow 190 44; bucket 100 62; signpost 146 74; cairn 30 134; vent 80 122`,
  ),
  'field-9': d(
    `kettle 48 62; vent 30 92; cairn 190 60; thistle 70 84; oldskull 160 58; cart 200 88; logs 90 122; thistle 150 126; vent 96 60; crow 60 40; signpost 140 118; kettle 208 126; rubble 170 40; cairn 88 146; thistle 34 124`,
  ),
  'work-3': d(
    `logs 48 44; chopblock 76 44; cart 204 72; kettle 24 62; vent 96 60; rubble 150 56; thistle 180 58; bucket 40 106; mooring 100 128; cairn 60 72; crow 110 46; thistle 116 118; vent 150 122; boat 40 146; barrow 150 74; oldskull 190 118`,
  ),
  'hall-3': d(
    `chain 90 27; chain 150 27; cart 120 48; rubble 60 44; crystals 190 44; kettle 70 128; bones 170 60; candles 96 40; rubble 176 134; crystals 100 134; oldskull 60 78; logs 26 116; bucket 146 42; crystals 26 62; broken 200 128; chain 40 27`,
  ),
  'lair-3': d(
    `chain 60 27; chain 180 27; kettle 44 60; kettle 196 60; rubble 26 78; crystals 210 82; bones 60 128; cart 190 134; candles 96 40; candles 148 40; oldskull 176 48; rubble 80 138; logs 28 98; logs 212 100; broken 60 44`,
  ),

  // ---- The Sunken Quarter: a town, up to its windows.
  'field-10': d(
    `chimney 60 40; boat 200 40; lilies 60 110; mooring 90 48; driftbarrel 140 100; frog 100 62; chimney 210 126; lilies 180 146; lamppost 124 58; deadlantern 30 78; twigs 200 100; driftbarrel 20 26; buoy 100 146; oldskull 190 60; bench 176 64; arch 60 96`,
  ),
  'field-11': d(
    `lamppost 104 60; arch 190 58; boat 200 28; chimney 220 40; bench 30 108; barrel 26 72; lilies 40 146; driftbarrel 170 24; chimney 100 150; rubble 60 56; signpost 118 126; frog 190 122; crow 144 44; broken 90 108; lilies 200 142; buoy 230 150; bucket 60 122`,
  ),
  'field-12': d(
    `lamppost 104 72; lamppost 140 72; boat 30 22; lilies 40 92; bench 60 104; driftbarrel 200 26; rubble 150 44; arch 176 132; chimney 24 146; frog 60 60; mooring 100 132; lilies 200 150; crow 170 60; barrel 86 44; broken 150 112; buoy 220 40`,
  ),
  'work-4': d(
    `logs 100 40; chopblock 128 44; boat 40 62; mooring 60 78; cart 214 66; lilies 30 110; chimney 24 136; driftbarrel 80 136; frog 100 90; bench 130 62; barrow 160 60; rubble 180 56; bucket 80 72; lilies 60 146; twigs 200 100; deadlantern 150 122`,
  ),
  'hall-4': d(
    `chain 60 27; chain 180 27; barrel 104 44; broken 150 44; candles 100 92; bones 60 48; crystals 26 46; papers 140 104; rubble 200 132; chain 150 27; cushion 120 142; candles 212 48; oldskull 144 132; bucket 170 48`,
  ),
  'lair-4': d(
    `chain 80 27; chain 156 27; candles 96 40; candles 150 40; bones 60 78; barrel 196 78; broken 66 104; rubble 184 112; crystals 100 134; oldskull 140 136; papers 180 64; chain 50 27; chain 196 27`,
  ),

  // ---- Bellfrost: everything stopped in the middle of something.
  'field-13': d(
    `snowman 104 42; sled 80 60; twigs 150 40; fence 30 130; logs 60 44; twigs 200 60; cairn 206 116; frozenbell 180 128; signpost 100 120; crow 150 122; bench 176 40; twigs 60 122; lamppost 134 58; birdhouse 40 60; twigs 110 136; rubble 140 136`,
  ),
  'field-14': d(
    `frozenbell 60 48; twigs 110 60; cairn 176 48; snowman 60 118; lamppost 120 120; sled 160 134; rubble 200 60; twigs 200 124; crow 84 60; oldskull 150 58; bench 60 92; signpost 96 140; twigs 140 100; candles 130 44`,
  ),
  'field-15': d(
    `frozenbell 80 58; frozenbell 170 130; rubble 60 100; cairn 150 60; lamppost 98 68; lamppost 142 68; twigs 40 72; twigs 200 100; candles 90 40; oldskull 176 62; crow 70 40; rubble 140 126; snowman 100 132; twigs 60 134; broken 190 74`,
  ),
  'work-5': d(
    `logs 48 44; chopblock 80 46; sled 100 62; cart 214 66; mooring 96 124; snowman 30 66; bucket 24 104; rubble 176 54; twigs 150 60; birdhouse 60 74; crow 116 44; twigs 180 108; bench 200 116; candles 120 116; frozenbell 160 124`,
  ),
  'hall-5': d(
    `rope 60 27; rope 100 27; rope 150 27; rope 190 27; frozenbell 200 60; candles 96 40; papers 60 60; rubble 170 132; cushion 100 132; broken 26 110; crystals 210 110; bones 150 58; banner 40 25; banner 206 25; web 14 30`,
  ),
  'lair-5': d(
    `rope 70 27; rope 100 27; rope 146 27; rope 176 27; frozenbell 30 104; frozenbell 208 104; candles 60 44; candles 186 44; papers 190 78; bones 50 80; rubble 60 134; crystals 180 136; banner 40 25; banner 204 25; broken 100 138`,
  ),
};
