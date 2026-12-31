import { short } from '../life';
import { climb } from '../sound';
import { make, picture } from './dom';

export interface Prize { coins: number; all: boolean; streak: number }

export function buildShine(dialog: HTMLElement, stage: HTMLElement) {
  const gold = stage.querySelector<HTMLElement>('.gold')!;
  const cool = () => { dialog.classList.remove('rising'); stage.style.removeProperty('--heat'); };

  // Fills the wait while the picture sharpens: light, sound and the coin count all climb until the burst.
  function heat(step: number, owed: Prize | null) {
    const k = Math.min(1, step / 11);
    climb(step, owed?.streak ?? 1, Boolean(owed));
    dialog.classList.add('rising');
    stage.style.setProperty('--heat', String(owed ? k : k * 0.35));
    if (!owed) return;
    const count = gold.querySelector('b') ?? gold.appendChild(make('b'));
    count.textContent = `+${short(Math.max(1, Math.round(owed.coins ** (k * 0.92))))}`;
    count.style.scale = String(0.4 + k * 0.45);
    count.animate([{ transform: `scale(1.35) rotate(${step % 2 ? 4 : -4}deg)` }, { transform: 'none' }], { duration: 110, easing: 'ease-out' });
    const { width, height } = stage.getBoundingClientRect();
    for (let i = 0; i < 3 + step / 2; i++) {
      const spark = make('i', { className: 'spark' });
      gold.append(spark);
      const turn = Math.random() * Math.PI * 2;
      const [x, y] = [Math.cos(turn) * (width * 0.62 + 90), Math.sin(turn) * (height * 0.62 + 90)];
      spark.animate([
        { transform: `translate(${x}px, ${y}px) scale(.3)`, opacity: 0 },
        { opacity: 1, offset: 0.35 },
        { transform: `translate(${x * 0.12}px, ${y * 0.12}px) scale(1.2) rotate(180deg)`, opacity: 0 },
      ], { duration: 420 - k * 140, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'both' }).onfinish = () => spark.remove();
    }
  }

  function reveal({ coins, all, streak }: Prize) {
    const total = make('b', { textContent: `+${short(coins)}` });
    const cheer = all ? 'Every painting today!' : streak > 1 ? `${streak} in a row` : '';
    const ingot = make('em', { textContent: '+1 gold bar' });
    ingot.prepend(picture('bar', 40));
    gold.replaceChildren(total, ...(cheer ? [make('span', { textContent: cheer })] : []), ingot);
    return total;
  }

  function countUp(total: HTMLElement, { coins, all }: Prize) {
    const started = Math.round(coins ** 0.92);
    const from = performance.now();
    const roll = (now: number) => {
      const k = Math.min(1, (now - from) / (all ? 1800 : 650));
      total.textContent = `+${short(Math.round(started + (coins - started) * (1 - (1 - k) ** 3)))}`;
      if (k < 1 && total.isConnected) requestAnimationFrame(roll);
    };
    requestAnimationFrame(roll);
  }

  function rain(waves: number) {
    const { width, height } = stage.getBoundingClientRect();
    const reach = Math.max(width, 320);
    for (let i = 0; i < waves * 34; i++) {
      const drop = make('i');
      if (i % 4 === 3) drop.className = 'spark';
      gold.append(drop);
      const x = (Math.random() - 0.5) * reach * 1.9;
      const up = -height * (0.25 + Math.random() * 0.6);
      const spin = () => `rotateY(${Math.round(Math.random() * 900)}deg)`;
      drop.animate([
        { transform: 'translate(0, 0) scale(.3)', opacity: 1, easing: 'cubic-bezier(.15,.7,.4,1)' },
        { transform: `translate(${x * 0.7}px, ${up}px) scale(1.15) ${spin()}`, opacity: 1, offset: 0.38, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${x}px, ${height * 0.8}px) ${spin()}`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 800, delay: (i % waves) * 380 + Math.random() * 160, fill: 'both' }).onfinish = () => drop.remove();
    }
  }

  return {
    heat,
    cool,
    reveal,
    clear() {
      gold.replaceChildren();
      dialog.classList.remove('won', 'all');
      cool();
    },
    burst(total: HTMLElement, prize: Prize) {
      dialog.classList.toggle('all', prize.all);
      dialog.classList.add('won');
      total.animate([
        { transform: 'scale(.85)' },
        { transform: 'scale(1.5) rotate(-4deg)', offset: 0.25 },
        { transform: 'scale(.92) rotate(1deg)', offset: 0.75 },
        { transform: 'none' },
      ], { duration: 620, easing: 'ease-out' });
      countUp(total, prize);
      rain(prize.all ? 4 : 2);
    },
  };
}
