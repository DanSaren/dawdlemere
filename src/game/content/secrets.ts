import type { TreasureId } from './abilities.ts';

/** Things in the scenery that were not put there by nature. Each waits for the right treasure. */
export interface Spot {
  /** The room of the picture it is in. */
  readonly room: string;
  readonly tool: TreasureId;
  readonly gives: 'piece' | 'bottle' | 'cache' | 'song';
  readonly text: string;
}

export const SPOTS: readonly Spot[] = [
  // ---- On the road
  { room: 'field-1', tool: 'bomb', gives: 'piece', text: 'The boulder by the pond has a crack in it.' },
  { room: 'field-2', tool: 'bow', gives: 'bottle', text: 'Someone hung a target in the corner, too high to reach.' },
  { room: 'field-3', tool: 'grapnel', gives: 'piece', text: 'A mooring post with nothing moored to it.' },
  { room: 'field-4', tool: 'bow', gives: 'piece', text: 'A painted eye watches from the roots.' },
  { room: 'field-5', tool: 'bomb', gives: 'cache', text: 'A round stone, set there on purpose.' },
  { room: 'field-6', tool: 'lamp', gives: 'piece', text: 'Brambles, thick as a wrist. They would burn.' },
  { room: 'field-7', tool: 'grapnel', gives: 'bottle', text: 'An iron ring on a post, facing the far ledge.' },
  { room: 'field-8', tool: 'bow', gives: 'piece', text: 'A target, scorched at the edges. Others have tried.' },
  { room: 'field-9', tool: 'handbell', gives: 'cache', text: 'A stone with a bell carved on it. It is listening.' },
  { room: 'field-10', tool: 'lamp', gives: 'piece', text: 'Thorns over an old doorstep.' },
  { room: 'field-11', tool: 'grapnel', gives: 'cache', text: 'A ferry post. The ferry is down there somewhere.' },
  { room: 'field-12', tool: 'bomb', gives: 'piece', text: 'The last stone of a wall that did not fall.' },
  { room: 'field-13', tool: 'lamp', gives: 'bottle', text: 'Frozen briars around something warm.' },
  { room: 'field-14', tool: 'handbell', gives: 'piece', text: 'A bell stone, rimed over. It leans toward sound.' },
  { room: 'field-15', tool: 'handbell', gives: 'cache', text: 'The highest stone. The wind stops beside it.' },
  // ---- Where people work
  { room: 'work-1', tool: 'bow', gives: 'song', text: 'A painted bird on a pole. It has been laughing at the woodcutters for years.' },
  { room: 'work-2', tool: 'grapnel', gives: 'song', text: 'Two posts, and between them a gap where a plank used to be.' },
  { room: 'work-3', tool: 'bomb', gives: 'song', text: 'A boulder that sounds hollow. The miners say it hums.' },
  { room: 'work-4', tool: 'lamp', gives: 'song', text: 'Brambles around a flat stone. There is writing on it.' },
  { room: 'work-5', tool: 'handbell', gives: 'song', text: 'A stone in the snow with a bell on it. It has been waiting for a visitor.' },
  // ---- Below ground
  { room: 'hall-1', tool: 'grapnel', gives: 'piece', text: 'An iron ring in the cellar wall, far too high for coats.' },
  { room: 'hall-2', tool: 'lamp', gives: 'piece', text: 'Dry roots over a gap in the wood. Warm air comes through.' },
  { room: 'hall-3', tool: 'bow', gives: 'piece', text: 'A target. Down here? Someone was bored.' },
  { room: 'hall-4', tool: 'handbell', gives: 'bottle', text: 'A bell stone under the water line. It rings when nobody is near.' },
  { room: 'hall-5', tool: 'bomb', gives: 'piece', text: 'A stone that does not match its neighbours, and knows it.' },
];
export const spotIn = (room: string): Spot | undefined => SPOTS.find((s) => s.room === room);
// ---- Songs, played on the reed pipe. Notes run from 1, low, to 5, high.

export type SongId = 'rain' | 'reel' | 'cradle' | 'hunt' | 'wick' | 'bells';
export interface Song {
  readonly name: string;
  readonly notes: string;
  /** Seconds before it works again. */
  readonly rest: number;
  readonly text: string;
}
export const SONGS: Readonly<Record<SongId, Song>> = {
  rain: { name: 'Rain on the Mere', notes: '53125', rest: 900, text: 'Every crop in the field grows by a third' },
  reel: { name: 'The Miller’s Reel', notes: '13135', rest: 1200, text: 'All work goes a quarter faster for five minutes' },
  cradle: { name: 'Cradle Song', notes: '32123', rest: 300, text: 'Foes nod off, and your hearts mend' },
  hunt: { name: 'The Hunt Is Up', notes: '15515', rest: 1800, text: 'The next one you meet is an elite' },
  wick: { name: 'Wick and Wisp', notes: '45453', rest: 900, text: 'A wisp comes to listen' },
  bells: { name: 'Five Bells', notes: '24153', rest: 600, text: 'Every ability is ready at once' },
};
export const SONG_IDS = Object.keys(SONGS) as SongId[];
/** The song written on the stone in each region's working ground. The sixth is not written anywhere. */
export const STONE_SONGS: readonly SongId[] = ['rain', 'reel', 'cradle', 'hunt', 'wick'];

// ---- Deeds: odd things that nobody tells you to do

export type DeedId =
  | 'hens'
  | 'lawn'
  | 'barefoot'
  | 'peeler'
  | 'openhand'
  | 'wall'
  | 'charcoal'
  | 'petting'
  | 'wishing'
  | 'gossip'
  | 'dawdle'
  | 'giant'
  | 'code'
  | 'matching'
  | 'motley'
  | 'practice'
  | 'names'
  | 'breath';
export interface Deed {
  readonly name: string;
  /** All that is said about it beforehand. */
  readonly riddle: string;
  readonly text: string;
}
export const DEEDS: Readonly<Record<DeedId, Deed>> = {
  hens: {
    name: 'Do Not Pick Them Up',
    riddle: 'The hens have a limit. Whoever found it does not talk about it.',
    text: 'You kept picking on a hen. The hens kept score.',
  },
  lawn: { name: 'Short Back and Sides', riddle: 'A tidy place has not one blade standing.', text: 'You cut every tuft in one place.' },
  barefoot: { name: 'Between the Toes', riddle: 'The grass is at its best without boots. The foes less so.', text: 'Ten foes, no boots.' },
  peeler: {
    name: 'The Right Tool',
    riddle: 'A king fears nothing but what hangs in his own kitchen.',
    text: 'You took the Royal Peeler to King Rutabaga.',
  },
  openhand: {
    name: 'Nothing to Hide Behind',
    riddle: 'A guardian would be impressed by an empty left arm.',
    text: 'You beat a guardian without a shield.',
  },
  wall: {
    name: 'Not Today',
    riddle: 'Three deep breaths, and nothing to show for them.',
    text: 'You blocked three heavy blows in one fight.',
  },
  charcoal: { name: 'Well Done', riddle: 'Any cook can burn one dinner.', text: 'You burnt twenty-five meals. The smell is historic.' },
  petting: {
    name: 'Who Is a Good Rock',
    riddle: 'Those who come along would not mind some attention.',
    text: 'You petted a companion thirty times.',
  },
  wishing: {
    name: 'Small Change',
    riddle: 'The mere has never refused a coin.',
    text: 'You threw a coin into the mere, and then four more.',
  },
  gossip: {
    name: 'All Ears',
    riddle: 'The people of Dawdlemere know more than they say, and say more than they know.',
    text: 'You heard a dozen rumours out.',
  },
  dawdle: {
    name: 'Dawdlemere',
    riddle: 'Do nothing. No, less than that. For half an hour.',
    text: 'You left everything alone for half an hour. You belong here.',
  },
  giant: {
    name: 'It Would Not Fit the Cart',
    riddle: 'Some vegetables have ambitions. Be there in person.',
    text: 'You pulled up a giant.',
  },
  code: {
    name: 'An Old Habit',
    riddle: 'Twice towards the sky, twice towards the earth, then side to side, twice. The fingers remember.',
    text: 'Up, up, down, down. You know the rest.',
  },
  matching: {
    name: 'Dressed for the Portrait',
    riddle: 'One smith, one metal, from hat to boots.',
    text: 'Weapon, shield and every bit of armour from one tier.',
  },
  motley: { name: 'Motley', riddle: 'White, green, blue, violet: a proper fool wears them all.', text: 'You wore four rarities at once.' },
  practice: { name: 'Getting Good at It', riddle: 'Anyone can fall over once.', text: 'You fell over ten times, and got up ten times.' },
  names: { name: 'On First-Name Terms', riddle: 'Five of them have names. Five at least.', text: 'You beat five different elites.' },
  breath: {
    name: 'Half a Heart',
    riddle: 'The best stories end with almost nothing left.',
    text: 'You beat a guardian with less than one heart to go.',
  },
};
export const DEED_IDS = Object.keys(DEEDS) as DeedId[];
export const SECRETS = SPOTS.length + SONG_IDS.length + DEED_IDS.length;
/** Everything that has been found out makes the next lesson a little easier. */
export const SECRET_WISDOM = 0.005;

/** What people say, if somebody stops to ask. Some of it is even useful. */
export const RUMOURS: readonly string[] = [
  'My aunt sang “Five Bells” every evening. It started on the second note. That is all I remember.',
  'The second note of “Five Bells” is higher than you think. Fourth one up.',
  'Third note of “Five Bells”? The lowest. You cannot miss it.',
  '“Five Bells” goes right up to the top for its fourth note. Then comes the middle one, like coming home.',
  'The hens? Lovely animals. Do not poke them.',
  'I threw a coin in the mere once. Then I felt silly. Perhaps I stopped too early.',
  'They say old elites are drawn to a certain tune. I would not whistle it.',
  'If you find a map, do not look for the place in your head. Look for it in the grass.',
  'Runes come out of standing stones, if you ask nicely and often.',
  'The king has a peeler. The king has nightmares about the peeler.',
  'There is a cracked boulder on Orchard Walk. My brother-in-law leans on it.',
  'A building that is fed works twice as hard. As do I.',
  'My grandfather did nothing for thirty minutes once. He called it his finest hour.',
  'Grey work teaches nothing. Go and find a bigger tree.',
  'Someone hung targets all over the place. Then he lost his bow down the Hollow Oak.',
  'The smith says matching armour does nothing. The smith’s portrait says otherwise.',
];
