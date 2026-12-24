import { CAREER, CATEGORIES } from './profile.ts';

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

// 경력에 적은 프로젝트 이름을 문서로 바꿉니다. 문서가 없는 이름이 있으면 빌드를 멈춥니다.
export const career = <T extends { id: string }>(projects: T[], jobs: readonly { period: string; org: string; role: string; note: string; projects: readonly string[] }[] = CAREER) =>
  jobs.map((job) => ({
    ...job,
    projects: job.projects.map((id) => {
      const found = projects.find((p) => p.id === id);
      if (!found) throw new Error(`profile.ts: CAREER 의 "${id}" 와 같은 이름의 문서가 src/content/projects/ 에 없습니다`);
      return found;
    }),
  }));

export const url = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
export const media = (path: string) => url(`media/${path.replace(/^\//, '')}`);
