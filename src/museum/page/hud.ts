import { CALM } from '../kit';
import { short, type Life } from '../life';
import { play, setSound, soundOn, stopTune } from '../sound';
import { iconUrl } from '../items';
import { $, buttonIcon, key, picture } from './dom';

export function buildMissions() {
  const button = $<HTMLButtonElement>('.missions');
  const goal = $('.goal');
  button.prepend(buttonIcon('order', 26));
  button.addEventListener('click', () => {
    button.ariaExpanded = String(button.ariaExpanded === 'false');
    button.classList.remove('fresh');
    play('page');
    button.blur();
  });
  const wording = (text: string | undefined) => text?.replace(/\d+/g, '');

  return {
    open() {
      button.ariaExpanded = 'true';
      button.classList.remove('fresh');
    },
    pop() {
      goal.animate(
        CALM.matches ? [] : [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: 0.5 }, { transform: 'none' }],
        { duration: 700, easing: 'ease-out' },
      );
    },
    follow(life: Life, reached: (done: string | undefined, next: string | undefined) => void) {
      let aimed = life.goal;
      return () => {
        if (wording(life.goal) !== wording(aimed)) {
          if (!CALM.matches) goal.animate([{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 350, easing: 'ease-out' });
          reached(aimed, life.goal);
          aimed = life.goal;
          button.classList.toggle('fresh', button.ariaExpanded === 'false');
        }
        goal.hidden = button.hidden = !life.goal;
        goal.textContent = life.goal ?? '';
      };
    },
  };
}

export function buildPowers(touch: boolean, toggleFlight: () => void, teleport: () => void) {
  const fly = $<HTMLButtonElement>('.fly');
  const jump = $<HTMLButtonElement>('.jump');
  fly.addEventListener('click', () => { toggleFlight(); fly.blur(); });
  jump.addEventListener('click', () => { teleport(); jump.blur(); });
  fly.prepend(buttonIcon('wings', 26));
  jump.prepend(buttonIcon('charm', 26));
  if (!touch) { fly.append(key('F')); jump.append(key('T')); }

  return ({ canFly, canJump, airborne }: { canFly: boolean; canJump: boolean; airborne: boolean }) => {
    fly.hidden = !canFly;
    jump.hidden = !canJump;
    fly.querySelector('span')!.textContent = airborne ? 'Land' : 'Fly';
  };
}

export function buildNotices(entered: Promise<void>) {
  const banner = $('.banner');
  const toast = $('.toast');
  return {
    async shout(text: string) {
      await entered;
      banner.textContent = text;
      banner.getAnimations().forEach((a) => a.cancel());
      banner.animate([
        { opacity: 0, transform: 'translate(-50%, -12px)' },
        { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.12 },
        { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.8 },
        { opacity: 0, transform: 'translate(-50%, 0)' },
      ], { duration: 2200, easing: 'ease-out' });
    },
    async tell(text: string) {
      await entered;
      toast.textContent = text;
      toast.getAnimations().forEach((a) => a.cancel());
      toast.animate([{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 1600 + text.length * 45 });
    },
  };
}

export function buildDay(life: Life) {
  const day = $('.day');
  const bars = day.querySelector<HTMLElement>('.bars')!;
  const coins = () => { day.querySelector('.coins')!.textContent = short(life.s.coins); };
  bars.append(picture('bar', 26, 'Gold bars'), '');
  return {
    coins,
    bars() { bars.lastChild!.textContent = String(life.cards.s.bars); },
    clock() {
      day.querySelector('i')!.textContent = `Day ${life.s.day}, `;
      day.querySelector('span b')!.textContent = life.clock;
      coins();
    },
  };
}

export function buildSoundButton() {
  const button = $<HTMLButtonElement>('.sound');
  const label = () => {
    button.querySelector('span')!.textContent = soundOn() ? 'Sound on' : 'Sound off';
    button.querySelector('img')!.src = iconUrl(soundOn() ? 'sound-on' : 'sound-off');
  };
  label();
  button.addEventListener('click', () => { setSound(!soundOn()); if (!soundOn()) stopTune(); label(); button.blur(); });
}
