import { CATEGORIES } from './profile.ts';

export type Category = keyof typeof CATEGORIES;
type Listed = { id: string; data: { category: string; featured: boolean; order: number } };

// 프로젝트를 분야별로 묶습니다. 분야 안에서는 featured 가 먼저이고 그다음 order 순서입니다. 프로젝트가 없는 분야는 제외합니다.
export const chapters = <T extends Listed>(projects: T[], categories: Record<string, { name: string }> = CATEGORIES) =>
  Object.entries(categories)
    .map(([key, category]) => ({
      key,
      ...category,
      projects: projects.filter((p) => p.data.category === key).sort((a, b) => Number(b.data.featured) - Number(a.data.featured) || a.data.order - b.data.order),
    }))
    .filter((chapter) => chapter.projects.length > 0);

export const url = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
export const media = (path: string) => url(`media/${path.replace(/^\//, '')}`);
