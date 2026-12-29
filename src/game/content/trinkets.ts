/** Small things with no use but a story. They sell, once somebody has had a good look. */
export interface Trinket {
  readonly name: string;
  readonly text: string;
  /** Worth, as a multiple of what a foe of the place carries. */
  readonly worth: number;
  /** Region from which it turns up. */
  readonly from: number;
}
export const TRINKETS: Readonly<Record<string, Trinket>> = {
  sock: { name: 'A Left Sock', text: 'The right one is out there, living its own life.', worth: 2, from: 0 },
  button: { name: 'Coat Button', text: 'Four holes. Three stories.', worth: 2, from: 0 },
  spoon: { name: 'Bent Spoon', text: 'Bent by the mind, or by toffee.', worth: 3, from: 0 },
  letter: { name: 'Unposted Letter', text: '“Dear Agnes, by the time you read this...” It stops there.', worth: 4, from: 0 },
  whistle: { name: 'Clay Whistle', text: 'One note. Not a good one.', worth: 3, from: 0 },
  conker: { name: 'Undefeated Conker', text: 'Retired at the top.', worth: 6, from: 0 },
  jam: { name: 'Jar of Something', text: 'The label says “Not Jam”.', worth: 4, from: 0 },
  acorn: { name: 'Acorn With a Face', text: 'Somebody drew it on. Probably.', worth: 3, from: 1 },
  spool: { name: 'Endless Spool', text: 'It ended.', worth: 4, from: 1 },
  mask: { name: 'Paper Fox Mask', text: 'Left behind after a dance nobody will admit to.', worth: 7, from: 1 },
  mirror: { name: 'Hand Mirror', text: 'You, but unhurried.', worth: 6, from: 1 },
  feather: { name: 'Ink-Black Feather', text: 'Writes by itself. Terrible spelling.', worth: 5, from: 1 },
  teacup: { name: 'Handleless Teacup', text: 'For the brave.', worth: 4, from: 2 },
  marble: { name: 'Warm Marble', text: 'Something inside is turning over in its sleep.', worth: 6, from: 2 },
  soap: { name: 'Volcanic Soap', text: 'Removes dirt, stains and fingerprints. All of them.', worth: 5, from: 2 },
  compass: { name: 'Shy Compass', text: 'Looks away when you look at it.', worth: 8, from: 2 },
  tooth: { name: 'Wooden Tooth', text: 'Oak. Someone had standards.', worth: 5, from: 3 },
  shell: { name: 'Talking Shell', text: 'It says “hello, this is the sea” and hangs up.', worth: 7, from: 3 },
  coin: { name: 'Two-Headed Coin', text: 'The heads do not get along.', worth: 9, from: 3 },
  doll: { name: 'Waterlogged Doll', text: 'Its hair is a little longer than yesterday.', worth: 7, from: 3 },
  globe: { name: 'Snow Globe', text: 'There is a tiny you in it, holding a snow globe.', worth: 9, from: 4 },
  mitten: { name: 'Mitten for Three Fingers', text: 'Do not ask who it fits.', worth: 6, from: 4 },
  candle: { name: 'Candle That Burns Up', text: 'Taller every evening.', worth: 8, from: 4 },
  watch: { name: 'Stopped Pocket Watch', text: 'Right twice a day, and smug about it.', worth: 12, from: 4 },
};
export const TRINKET_IDS = Object.keys(TRINKETS);
