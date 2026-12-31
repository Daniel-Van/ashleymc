import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import site from './site.json';

const seriesIds = site.series.map((s) => s.id);

export const collections = {
  works: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/works' }),
    schema: ({ image }) =>
      z.object({
        title: z.string(),
        image: image(),
        alt: z.string(),
        series: z.string().refine((id) => seriesIds.includes(id), {
          message: `series must be one of: ${seriesIds.join(', ')}`,
        }),
        order: z.number().default(99),
        featured: z.boolean().default(false),
        year: z.coerce.string().optional(),
        medium: z.string().optional(),
        size: z.string().optional(),
        print: z.url({ protocol: /^https$/ }).optional(),
        standIn: z.object({ artist: z.string(), source: z.url() }).optional(),
      }),
  }),
};
