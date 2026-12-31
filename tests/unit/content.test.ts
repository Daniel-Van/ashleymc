import { expect, it } from 'vitest';
import { checkWorks, readWork, writeWork, type Site, type Work } from '../../server/src/content.ts';

const site = { series: [{ id: 'one', title: 'One', wall: 'pink' }] } as unknown as Site;
const work: Work = { id: 'a-pond', title: 'A pond', alt: 'A pond', series: 'one', order: 1, featured: false, year: '2026', medium: 'Oil', size: '', print: 'https://prints.example/pond', text: 'Hello', image: 'a-pond.jpg' };

it('keeps the print link through a save', () => {
  const [saved] = checkWorks([work], site, [work]);
  expect(saved.print).toBe(work.print);
  expect(readWork(work.id, writeWork(saved), work.image).print).toBe(work.print);
});

it('refuses a print link that is not https', () => {
  for (const print of ['javascript:alert(1)', 'http://prints.example', 'https://', 'https://a b'])
    expect(() => checkWorks([{ ...work, print }], site, [work])).toThrow('https');
});
