export type Slot = 'hand' | 'hair' | 'ears' | 'neck' | 'wrist' | 'charm' | 'back' | 'frog' | 'magic';
export interface Gift { id: string; name: string; slot: Slot; price?: number }

export const GIFTS: Gift[] = [
  { id: 'ribbon', name: 'Red ribbon', slot: 'hair', price: 60 },
  { id: 'bluebow', name: 'Blue bow', slot: 'hair', price: 60 },
  { id: 'daisy', name: 'Daisy clip', slot: 'hair', price: 90 },
  { id: 'halo', name: 'Halo', slot: 'hair', price: 250_000 },
  { id: 'crown', name: 'Gold crown', slot: 'hair', price: 100e6 },
  { id: 'beret', name: 'Artist beret', slot: 'hair' },
  { id: 'catears', name: 'Cat ears', slot: 'hair' },
  { id: 'duck', name: 'Rubber duck', slot: 'hair' },
  { id: 'balloon', name: 'Heart balloon', slot: 'hand', price: 0 },
  { id: 'pearls', name: 'Pearl earrings', slot: 'ears', price: 120 },
  { id: 'stars', name: 'Star earrings', slot: 'ears', price: 180 },
  { id: 'berries', name: 'Strawberry earrings', slot: 'ears', price: 240 },
  { id: 'diamonds', name: 'Diamond earrings', slot: 'ears', price: 100_000 },
  { id: 'beads', name: 'Bead necklace', slot: 'neck', price: 100 },
  { id: 'locket', name: 'Heart locket', slot: 'neck', price: 300 },
  { id: 'bracelet', name: 'Friendship bracelet', slot: 'wrist', price: 80 },
  { id: 'bangle', name: 'Gold bangle', slot: 'wrist', price: 600 },
  { id: 'frogkey', name: 'Frog keychain', slot: 'charm', price: 70 },
  { id: 'starkey', name: 'Star keychain', slot: 'charm', price: 70 },
  { id: 'berrykey', name: 'Strawberry keychain', slot: 'charm', price: 70 },
  { id: 'bow', name: 'Bow for the frog', slot: 'frog', price: 40 },
  { id: 'frogcrown', name: 'Tiny frog crown', slot: 'frog', price: 10_000 },
  { id: 'goldfrog', name: 'Golden frog', slot: 'frog', price: 50e9 },
  { id: 'charm', name: 'Doorway charm', slot: 'magic', price: 2_500 },
  { id: 'wings', name: 'Butterfly wings', slot: 'back', price: 2e6 },
  { id: 'stardust', name: 'Stardust', slot: 'magic', price: 2e9 },
];
export const giftById = new Map(GIFTS.map((g) => [g.id, g]));
export const RARE = 100_000;

export const STICKERS = [
  { id: 'star', name: 'Star' }, { id: 'flower', name: 'Flower' }, { id: 'sleepy', name: 'Sleepy' }, { id: 'wow', name: 'Wow' }, { id: 'lol', name: 'Lol' }, { id: 'frog', name: 'Frog' },
] as const;
export type StickerId = (typeof STICKERS)[number]['id'];
export const STICKER_PRICE = 30;

export const SECRETS: { id: string; name: string; coins: number; gift?: string }[] = [
  { id: 'paintings', name: 'Saw every painting', coins: 500, gift: 'beret' },
  { id: 'cat', name: 'Best friends with the cat', coins: 100, gift: 'catears' },
  { id: 'flush', name: 'Flush, flush, flush', coins: 50, gift: 'duck' },
  { id: 'frog', name: 'The frog loves you', coins: 150 },
  { id: 'scarecrow', name: 'Said hi to the scarecrow', coins: 100 },
  { id: 'fireflies', name: 'Fireflies by the pond', coins: 200 },
  { id: 'books', name: 'Read the whole shelf', coins: 100 },
  { id: 'chef', name: 'Ate one of everything', coins: 400 },
  { id: 'together', name: 'Sat with a friend', coins: 200 },
  { id: 'honey', name: 'Somebody opened the honey', coins: 2000 },
  { id: 'clog', name: 'Clogged the toilet', coins: 300 },
  { id: 'farm', name: 'Grew the whole farm', coins: 1e12, gift: 'goldfrog' },
  { id: 'bigfrog', name: 'Big frog', coins: 200 },
  { id: 'palace', name: 'Filled the palace', coins: 1e9, gift: 'goldfrog' },
];
