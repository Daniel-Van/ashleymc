export interface Work {
  id: string; title: string; alt: string; series: string; order: number; featured: boolean;
  year: string; medium: string; size: string; print: string; text: string; image: string; fresh?: boolean;
  standIn?: { artist: string; source: string };
}
export interface Site {
  name: string; signoff: string; bioTitle: string; bio: string[]; words: Record<string, string>; email: string; instagram: string;
  exhibitions: { year: string; title: string; place: string }[]; hiddenFromSearch: boolean; series: { id: string; title: string; wall: string }[];
}

export class Problem extends Error { constructor(message: string, readonly status = 400) { super(message); } }

const WALLS = ['indigo', 'butter', 'pink', 'green'];
const ID = /^[a-z0-9][a-z0-9-]{0,60}$/;
// Descriptions stay plain: pasted HTML or a missing picture would run on the site or stop it building.
const plain = (text: string) => text.replaceAll('<', '&lt;').replaceAll('![', '!\\[');
const typed = (text: string) => text.replaceAll('&lt;', '<').replaceAll('!\\[', '![');
const value = (raw: string) => (raw.startsWith('"') ? String(JSON.parse(raw)) : raw.replace(/^'(.*)'$/, '$1'));

export function readWork(id: string, file: string, image: string): Work {
  const [, head = '', text = ''] = file.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/) ?? [];
  const facts: Record<string, string> = {};
  const nested: Record<string, string> = {};
  for (const line of head.split('\n')) {
    const [, deep, key, raw] = line.match(/^(\s*)(\w+):\s*(.*?)\s*$/) ?? [];
    if (key && raw) (deep ? nested : facts)[key] = value(raw);
  }
  return {
    id, image, title: facts.title ?? id, alt: facts.alt ?? '', series: facts.series ?? '', order: Number(facts.order ?? 99), featured: facts.featured === 'true',
    year: facts.year ?? '', medium: facts.medium ?? '', size: facts.size ?? '', print: facts.print ?? '', text: typed(text.trim()),
    ...(nested.artist && nested.source ? { standIn: { artist: nested.artist, source: nested.source } } : {}),
  };
}

export function writeWork(work: Work) {
  const quote = (text: string) => JSON.stringify(text);
  const lines = [`title: ${quote(work.title)}`, `image: ./${work.id}.jpg`, `alt: ${quote(work.alt || work.title)}`, `series: ${work.series}`, `order: ${work.order}`, `featured: ${work.featured}`];
  for (const key of ['year', 'medium', 'size', 'print'] as const) if (work[key]) lines.push(`${key}: ${quote(work[key])}`);
  if (work.standIn) lines.push('standIn:', `  artist: ${quote(work.standIn.artist)}`, `  source: ${quote(work.standIn.source)}`);
  return `---\n${lines.join('\n')}\n---\n\n${plain(work.text)}\n`;
}

const words = (raw: unknown, most: number, what: string) => {
  if (typeof raw !== 'string' || raw.length > most) throw new Problem(`${what} is too long`);
  return raw.trim();
};

export function checkSite(raw: Site, now: Site): Site {
  const line = (key: 'name' | 'signoff' | 'bioTitle') => words(raw[key], 200, 'Text');
  const name = line('name');
  if (!name) throw new Problem('The name is empty');
  const email = words(raw.email, 200, 'Email');
  if (email && !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(email)) throw new Problem('That email address looks wrong');
  const instagram = words(raw.instagram, 200, 'Instagram').replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, '').replace(/^@/, '').replace(/[/?].*$/, '');
  if (!/^[\w.]{0,30}$/.test(instagram)) throw new Problem('That Instagram name looks wrong');
  if (!Array.isArray(raw.series) || !raw.series.length || raw.series.length > 20 || new Set(raw.series.map((s) => s.id)).size < raw.series.length) throw new Problem('Check the groups');
  const series = raw.series.map(({ id, title, wall }) => {
    if (!ID.test(id) || !WALLS.includes(wall) || !words(title, 60, 'Group name')) throw new Problem('A group needs a name');
    return { id, title: title.trim(), wall };
  });
  if (!Array.isArray(raw.exhibitions) || raw.exhibitions.length > 100) throw new Problem('Keep it to 100 exhibitions');
  return {
    name, signoff: line('signoff'), bioTitle: line('bioTitle'), email, instagram, series, hiddenFromSearch: raw.hiddenFromSearch !== false,
    bio: raw.bio.map((p) => words(p, 3000, 'The bio')).filter(Boolean),
    words: Object.fromEntries(Object.keys(now.words).map((key) => [key, words(raw.words[key], 600, 'Text') || now.words[key]])),
    exhibitions: raw.exhibitions.map((s) => ({ year: words(s.year, 20, 'Year'), title: words(s.title, 200, 'Show name'), place: words(s.place, 200, 'Place') })).filter((s) => s.title),
  };
}

export function checkWorks(raw: Work[], site: Site, now: Work[]): Work[] {
  if (!Array.isArray(raw) || !raw.length) throw new Problem('Keep at least one painting');
  if (raw.length > 400 || new Set(raw.map((w) => w.id)).size < raw.length) throw new Problem('Check the paintings');
  return raw.map((w) => {
    const before = now.find((old) => old.id === w.id);
    if (!ID.test(w.id) || !site.series.some((s) => s.id === w.series)) throw new Problem('Check the paintings');
    if (w.fresh ? !/^[0-9a-f]{40}$/.test(w.image) : !before) throw new Problem('A painting is missing its photo');
    const title = words(w.title, 200, 'A title');
    if (!title) throw new Problem('A painting needs a title');
    const print = words(w.print ?? '', 500, 'The print link');
    if (print && !(/^https:\/\/[^\s"'<>]+$/.test(print) && URL.canParse(print))) throw new Problem('The print link must start with https://');
    return {
      id: w.id, title, alt: words(w.alt, 600, 'A description'), series: w.series, order: Math.max(0, Math.min(9999, Math.round(Number(w.order)) || 0)), featured: w.featured === true,
      year: words(w.year, 60, 'Year'), medium: words(w.medium, 200, 'Materials'), size: words(w.size, 100, 'Size'), print, text: words(w.text, 6000, 'Text'),
      image: w.fresh ? w.image : before!.image, ...(w.fresh ? { fresh: true } : {}), ...(before?.standIn && !w.fresh ? { standIn: before.standIn } : {}),
    };
  });
}
