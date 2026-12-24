'use client';
// 화면이 뜨면 저장소의 최신 수집본(매일 06:00 갱신)을 받아 번들 데이터를 대체한다.
// 웹 배포·앱인토스 번들을 다시 올리지 않아도 가격이 최신으로 유지된다. 실패하면 번들 데이터 그대로.
import { useEffect, useState } from 'react';
import type { RoomsData } from './types';

export const LIVE_ROOMS_URL = 'https://raw.githubusercontent.com/aiyuj/room-deal/main/data/rooms.json';
let cached: RoomsData | null | undefined;
let inflight: Promise<RoomsData | null> | null = null;

export function pickNewer(bundled: RoomsData, live: unknown): RoomsData | null {
  const d = live as Partial<RoomsData> | null;
  if (!d || typeof d.collectedAt !== 'string' || !d.rooms || !Array.isArray(d.presets) || !Array.isArray(d.cities)) return null;
  return d.collectedAt > bundled.collectedAt ? (d as RoomsData) : null;
}

export async function fetchLiveRooms(bundled: RoomsData): Promise<RoomsData | null> {
  try {
    const r = await fetch(`${LIVE_ROOMS_URL}?t=${Math.floor(Date.now() / 600_000)}`, { cache: 'no-store' });
    if (!r.ok) return null;
    return pickNewer(bundled, await r.json());
  } catch { return null; }
}

export function useLiveRooms(bundled: RoomsData): RoomsData {
  const [data, setData] = useState<RoomsData>(cached ?? bundled);
  useEffect(() => {
    if (cached !== undefined) { if (cached) setData(cached); return; }
    inflight ??= fetchLiveRooms(bundled).then((d) => { cached = d; return d; });
    let on = true;
    void inflight.then((d) => { if (on && d) setData(d); });
    return () => { on = false; };
  }, [bundled]);
  return data;
}
