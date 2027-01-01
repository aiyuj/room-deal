import { describe, it, expect } from 'vitest';
import { livePresets, roomsFor, cheapestByCity, fmtDate, fmtReviews } from '../rooms';
import type { RoomsData } from '../types';
import { parseStays, pickRooms, datePresets } from '../../scripts/collect/stays.mjs';

const room = (priceKRW: number, extra = {}) => ({ name: 'h', rating: 4.5, reviews: 100, priceKRW, freeCancel: true, image: null, url: 'https://accommodation.myrealtrip.com/union/products/1', ...extra });
const d: RoomsData = { collectedAt: '2026-12-20', presets: [{ id: 'xmas', label: '12/25', checkIn: '2026-12-25', checkOut: '2026-12-26' }, { id: 'old', label: 'x', checkIn: '2026-12-01', checkOut: '2026-12-02' }], cities: [{ id: 'seoul', name: '서울' }, { id: 'busan', name: '부산' }], rooms: { 'xmas:seoul': { picked: [room(100000)], scanned: 3 } } };

describe('rooms', () => {
  it('지난 날짜 프리셋은 숨긴다', () => { expect(livePresets(new Date('2026-12-20T00:00:00Z'), d.presets).map((p) => p.id)).toEqual(['xmas']); });
  it('셀 조회·도시별 최저가', () => {
    expect(roomsFor('xmas', 'seoul', d)).toHaveLength(1); expect(roomsFor('xmas', 'busan', d)).toEqual([]);
    expect(cheapestByCity('xmas', d).map((x) => x.room?.priceKRW ?? null)).toEqual([100000, null]);
  });
  it('표기', () => { expect(fmtDate('2026-12-24')).toBe('12/24 (목)'); expect(fmtReviews(13852)).toBe('1.4만'); });
});
describe('수집기', () => {
  const widget = { widget: { type: 'ListView', children: [
    { type: 'ListViewItem', onClickAction: { url: 'https://accommodation.myrealtrip.com/union/products/9?checkIn=x' }, children: [ { type: 'Image', src: 'https://img/a.jpg' }, { type: 'Text', value: '토요코인 서울영등포' }, { type: 'Badge', label: '무료취소' }, { type: 'Text', value: '⭐ 4.5 (1,726)' }, { type: 'Text', value: '147,889원/박' } ] },
    { type: 'ListViewItem', onClickAction: { url: 'https://accommodation.myrealtrip.com/union/products/8' }, children: [ { type: 'Text', value: '리뷰 없는 곳' }, { type: 'Text', value: '(0)' }, { type: 'Text', value: '50,000원/박' } ] },
  ] } };
  it('이름·평점·리뷰·가격·무료취소·URL(쿼리 제거)', () => {
    const r = parseStays(widget) as { url: string }[];
    expect((r as { url: string }[])[0]).toMatchObject({ name: '토요코인 서울영등포', rating: 4.5, reviews: 1726, priceKRW: 147889, freeCancel: true, url: 'https://accommodation.myrealtrip.com/union/products/9' });
    expect((r as unknown[])[1]).toMatchObject({ rating: null, reviews: 0, priceKRW: 50000, freeCancel: false });
  });
  it('평점 4.0↑·리뷰 50↑만 싼 순, 같은 숙소 중복 제거', () => {
    const picked = pickRooms([room(90000, { url: 'u1' }), room(80000, { url: 'u1' }), room(70000, { url: 'u2', reviews: 3 }), room(85000, { url: 'u3', rating: 3.9 })]);
    expect((picked as { priceKRW: number }[]).map((r) => r.priceKRW)).toEqual([80000]);
  });
  it('날짜 프리셋: 지난 날짜 제외, 주말은 다음 토요일', () => {
    const p = datePresets(new Date('2026-12-26T03:00:00Z')); // KST 12/26(토)
    expect((p as { id: string; checkIn: string; checkOut: string }[]).map((x) => x.id)).toEqual(['nye', 'weekend', 'seollal']); // 설 2/6은 42일 뒤
    expect((p as { id: string; checkIn: string }[]).find((x) => x.id === "weekend")?.checkIn).toBe('2027-01-02');
    expect((p as { checkOut: string }[])[0].checkOut).toBe('2027-01-01');
  });
  it('날짜 프리셋: 새해가 되면 1년 뒤 크리스마스·연말은 빼고, 60일 안 연휴(설)를 넣는다', () => {
    const p = datePresets(new Date('2027-01-01T01:00:00Z')) as { id: string; label: string; checkIn: string; checkOut: string }[]; // KST 1/1(금)
    expect(p.map((x) => x.id)).toEqual(['weekend', 'seollal', 'samil']);
    expect(p.find((x) => x.id === 'seollal')).toMatchObject({ label: '설 연휴 2/6', checkIn: '2027-02-06', checkOut: '2027-02-07' });
  });
  it('날짜 프리셋: 크리스마스·연말은 체크인 45일 안일 때만', () => {
    const ids = (iso: string) => (datePresets(new Date(iso)) as { id: string }[]).map((x) => x.id);
    expect(ids('2027-11-01T03:00:00Z')).not.toContain('xmas'); // 54일 전
    expect(ids('2027-11-20T03:00:00Z')).toEqual(expect.arrayContaining(['xmas-eve', 'xmas', 'nye']));
  });
});
