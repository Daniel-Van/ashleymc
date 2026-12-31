import { track } from '../../lib/track';
import { short, type Life } from '../life';
import { play } from '../sound';

interface Needs {
  life: Life;
  game: { tell(text: string): void; party(): void };
  shout(text: string): void;
}

export function announceNews({ life, game, shout }: Needs) {
  life.found = ({ name, coins }) => {
    shout('Secret found');
    game.tell(`${name}. ${short(coins)} coins`);
    play('secret');
    track('house_secret', { item: name });
  };
  life.cheer = (title, coins, bars) => {
    shout(title);
    game.party();
    game.tell(`+${short(coins)} gold, +${bars} gold bar${bars > 1 ? 's' : ''}`);
    play('jackpot');
    track('house_level', { item: title });
  };
  life.gossip = () => game.tell('Something is happening at the café');
}
