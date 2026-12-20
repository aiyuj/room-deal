import raw from '@/data/rooms.json';
import type { City, Preset, Room, RoomsData } from './types';

const data = raw as unknown as RoomsData;
export const COLLECTED_AT = data.collectedAt;
export const CITIES: City[] = data.cities;

// 지난 날짜 프리셋은 숨긴다(정적 빌드 뒤에도 클라이언트에서 다시 거른다)
export function livePresets(now: Date, presets: Preset[] = data.presets): Preset[] {
  const today = new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
  return presets.filter((p) => p.checkIn >= today);
}
export function roomsFor(presetId: string, cityId: string, d: RoomsData = data): Room[] {
  return d.rooms[`${presetId}:${cityId}`]?.picked ?? [];
}
export const cellKey = (presetId: string, cityId: string) => `${presetId}:${cityId}`;
export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
export const fmtReviews = (n: number) => (n >= 10_000 ? `${(n / 10_000).toFixed(1).replace(/\.0$/, '')}만` : n.toLocaleString('ko-KR'));
// 도시별 최저가 한 줄(홈 상단 요약·SEO)
export function cheapestByCity(presetId: string, d: RoomsData = data): { city: City; room: Room | null }[] {
  return d.cities.map((city) => ({ city, room: roomsFor(presetId, city.id, d)[0] ?? null }));
}
// 체크인 날짜 → "12/24 (목)"
export function fmtDate(ymd: string): string {
  const d = new Date(ymd + 'T00:00:00+09:00');
  return `${d.getMonth() + 1}/${d.getDate()} (${'일월화수목금토'[d.getDay()]})`;
}
