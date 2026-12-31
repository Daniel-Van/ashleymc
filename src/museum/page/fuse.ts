import { track } from '../../lib/track';
import { TIERS, type Fusing, type Won } from '../cards';
import type { Life } from '../life';
import { play } from '../sound';
import type { Place } from '../wire';

interface Needs {
  life: Life;
  game: { readonly paused: boolean; readonly place: Place; tell(text: string): void };
  spin(won: boolean): Promise<void>;
  showWon(won: Won[]): void;
}

export const buildFuse = ({ life, game, spin, showWon }: Needs) => async (sets: Fusing[]) => {
  const won = life.cards.fuse(sets);
  if (!won) return;
  const spun = sets.reduce((sum, { times }) => sum + times, 0);
  track('house_fused', { item: sets.length > 1 ? 'Everything' : TIERS[sets[0].tier], won: String(won.length > 0), sets: spun });
  await spin(won.length > 0);
  if (won.length && !game.paused && game.place === 'dock') showWon(won);
  else if (won.length) { play('jackpot'); game.tell(spun > 1 ? `You won ${spun} better cards` : `You won a ${TIERS[won[0].tier]} card`); }
  else { play('no'); game.tell(spun > 1 ? `Lost ${spun * 2} cards` : 'Lost two cards'); }
};
