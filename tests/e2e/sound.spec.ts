import { expect, test } from './play.ts';

declare global { interface Window { speakers: AudioContext; loudest(): number } }

test('one tap turns the sound on, and the piano plays until she stops or leaves', async ({ play, hasTouch }) => {
  const { page } = play;
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor() { super(); window.speakers = this; }
      createBufferSource() {
        const source = super.createBufferSource();
        const meter = this.createAnalyser();
        source.connect(meter);
        source.addEventListener('ended', () => { window.loudest = () => 0; });
        const start = source.start.bind(source);
        source.start = (...when: [number?, number?, number?]) => {
          if ((source.buffer?.duration ?? 0) > 60) window.loudest = () => { const wave = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(wave); return Math.max(...wave); };
          start(...when);
        };
        return source;
      }
    };
  });
  await play.open();
  await page.waitForTimeout(500);
  if (hasTouch) await page.touchscreen.tap(200, 300);
  else await page.mouse.click(400, 300);
  await expect.poll(() => page.evaluate(() => window.speakers.state)).toBe('running');

  await play.visit('inside');
  await play.at('Play the piano');
  await play.use();
  await expect(play.act).toContainText('Stop playing');
  await expect.poll(() => page.evaluate(() => window.loudest?.() ?? 0), { timeout: 15_000 }).toBeGreaterThan(0.01);
  await play.use();
  await expect(play.act).toContainText('Play the piano');
  await expect.poll(() => page.evaluate(() => window.loudest()), { timeout: 15_000 }).toBe(0);

  await play.use();
  await expect(play.act).toContainText('Stop playing');
  await play.visit('garden');
  await play.visit('inside');
  await play.at('Play the piano');
});
