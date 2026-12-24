// 배포 경로입니다. GitHub Pages 의 저장소 페이지에 올릴 때는 SITE_BASE=/저장소이름 으로 빌드합니다.
export const BASE = (process.env.SITE_BASE ?? '').replace(/\/$/, '');
export const SITE = process.env.SITE_URL || undefined;
