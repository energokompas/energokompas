import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const FORBIDDEN_URL_TOKENS = [
  'utm_',
  'ref=',
  'aff=',
  'affiliate',
  'rozetka.',
  'prom.ua',
  'epicentrk.',
  'amazon.',
  'aliexpress.',
  'patreon.com',
  'buymeacoffee.com',
  'ko-fi.com',
  'send.monobank.ua',
];

const ALLOWLISTED_PRESET_HASHES = [
  '#preset=xpon-12v-dc',
  '#preset=cable-pd-check',
  '#preset=tariff-night-recharge',
  '#preset=room-cooling',
  '#preset=solar-erb',
  '#preset=family-60plus-care',
  '#preset=osbb-share',
  '#preset=osbb-gen',
  '#preset=boiler-ups',
  '#preset=power-return-5m',
  '#preset=hydroaccumulator',
  '#preset=e10-storage',
  '#preset=solid-fuel-ups',
  '#preset=tco-compare',
  '#preset=house-credit-673',
  '#preset=boiler-window',
  '#preset=window-schedule',
  '#preset=septic-backup',
  '#preset=station-vs-inverter',
  '#preset=fda-fridge',
  '#preset=water-kmu-261',
  '#preset=lifepo4-winter',
  '#preset=svitlodim-2026',
  '#preset=voltage-relay-return',
  '#preset=summer-akb-storage',
  '#preset=cooking-wh-budget',
  '#preset=high-floor-water',
  '#preset=no-gas-prep',
  '#preset=tariff-post-apr2027',
  '#preset=summer-heat-blackout',
] as const;

const safeHttpsSourceSchema = z
  .url()
  .refine((u) => u.startsWith('https://'), {
    message: 'Source URL must use HTTPS',
  })
  .refine(
    (u) => {
      const lower = u.toLowerCase();
      return !FORBIDDEN_URL_TOKENS.some((tok) => lower.includes(tok));
    },
    {
      message: 'Source URL must not contain affiliate, tracking, marketplace, or donation links',
    },
  );

const guides = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guides', retainBody: false }),
  schema: z.object({
    title: z.string().min(5).max(120),
    description: z.string().min(20).max(260),
    locale: z.enum(['uk', 'ru', 'en']),
    slugKey: z.string().regex(/^[a-z0-9-]+$/),
    evergreenOnly: z.literal(true),
    brandNeutral: z.literal(true),
    safetyNotice: z.string().min(20),
    calculatorHashPreset: z.enum(ALLOWLISTED_PRESET_HASHES),
    lastReviewed: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    datePublished: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    dateModified: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    sourceHash: z.string().min(6).max(64).optional(),
    validUntil: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    diagramSvg: z
      .string()
      .regex(/^\/guides-svg\/[a-z0-9-]+\.svg$/)
      .optional(),
    diagramAlt: z.string().min(10).optional(),
    sources: z
      .array(
        z.object({
          label: z.string().min(3),
          url: safeHttpsSourceSchema,
        }),
      )
      .min(1),
    order: z.number().int().min(1).max(100),
    faq: z
      .array(
        z.object({
          q: z.string().min(5).max(200),
          a: z.string().min(10).max(800),
        }),
      )
      .max(6)
      .optional(),
  }),
});

export const collections = { guides };
