import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORIES } from './profile.ts';

// 측정 결과 1건. before, after 가 숫자로 있으면 막대로 그리고, 없으면 afterText 만 문장으로 표시합니다.
const result = z.object({
  label: z.string(),
  before: z.number().optional(),
  after: z.number().optional(),
  target: z.number().optional(),
  max: z.number().optional(),
  beforeName: z.string().default('변경 전'),
  afterName: z.string().default('변경 후'),
  beforeText: z.string().optional(),
  afterText: z.string(),
  targetText: z.string().optional(),
  cond: z.string().optional(),
  // true 면 메인 페이지의 프로젝트 카드에도 표시합니다.
  home: z.boolean().default(false),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      // 분야. src/profile.ts 의 CATEGORIES 에 있는 key 입니다. 메인 페이지에서 분야별로 묶어 표시합니다.
      category: z.enum(Object.keys(CATEGORIES) as [keyof typeof CATEGORIES, ...(keyof typeof CATEGORIES)[]]),
      // 분야 안에서의 순서. 작은 값이 먼저입니다.
      order: z.number(),
      period: z.coerce.string(),
      role: z.string(),
      status: z.string().optional(),
      stack: z.record(z.string(), z.array(z.string())),
      links: z.object({ repo: z.string().url().optional(), live: z.string().url().optional() }).default({}),
      // true 면 메인 페이지에서 큰 카드로 표시하고 분야 안에서 먼저 놓습니다.
      featured: z.boolean().default(false),
      // 대표 이미지. video 와 poster 는 public/media/ 아래 경로, image 는 이 문서 옆의 파일, figure 는 src/content/projects/ 아래의 SVG 입니다.
      hero: z
        .object({
          video: z.string().optional(),
          poster: z.string().optional(),
          image: image().optional(),
          figure: z.string().optional(),
          alt: z.string(),
          caption: z.string().optional(),
        })
        .optional(),
      // 메인 페이지의 큰 카드에서 대표 이미지 아래에 놓는 작은 이미지
      shots: z.array(z.object({ src: image(), alt: z.string() })).default([]),
      // 직접 한 일. 메인 페이지의 큰 카드에 표시합니다.
      scope: z.array(z.string()).default([]),
      results: z.array(result).default([]),
    }),
});

export const collections = { projects };
