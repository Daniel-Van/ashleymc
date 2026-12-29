import { getCollection, type CollectionEntry } from 'astro:content';
import site from '../site.json';

export type Work = CollectionEntry<'works'>;

export const link = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;

export const seriesOf = (work: Work) => site.series.find((s) => s.id === work.data.series)!;

export async function allWorks(): Promise<Work[]> {
  const rank = (w: Work) => site.series.findIndex((s) => s.id === w.data.series);
  return (await getCollection('works')).sort(
    (a, b) => rank(a) - rank(b) || a.data.order - b.data.order || a.id.localeCompare(b.id),
  );
}
