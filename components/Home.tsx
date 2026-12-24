'use client';
// 기능 하나: 날짜 칩 → 도시 칩 → 지금 예약 가능한 방 8개(싼 순). 그 외 아무것도 없음.
import { useEffect, useMemo, useState } from 'react';
import type { City, Preset, RoomsData } from '@/lib/types';
import { cellKey, fmtDate, fmtReviews, livePresets, won } from '@/lib/rooms';
import { withAffiliate } from '@/lib/affiliate';
import { openExternal } from '@/lib/open';
import { trackClick } from '@/lib/analytics';
import { markBuyClick, watchReturnAfterBuy } from '@/lib/review';
import { useLiveRooms } from '@/lib/liveRooms';

export function Home({ data: bundled }: { data: RoomsData }) {
  const data = useLiveRooms(bundled); // 저장소 최신 수집본(매일 갱신)로 교체
  const [presets, setPresets] = useState<Preset[]>(data.presets);
  const [pid, setPid] = useState(data.presets[0]?.id ?? '');
  const [cid, setCid] = useState<string>(data.cities[0]?.id ?? 'seoul');
  useEffect(() => { const live = livePresets(new Date(), data.presets); setPresets(live); if (!live.some((p) => p.id === pid) && live[0]) setPid(live[0].id); }, [data.presets, pid]);
  useEffect(() => { try { const c = localStorage.getItem('city'); if (c && data.cities.some((x) => x.id === c)) setCid(c); } catch { /* 무시 */ } }, [data.cities]);
  useEffect(() => watchReturnAfterBuy(), []);

  const preset = presets.find((p) => p.id === pid) ?? presets[0];
  const rooms = useMemo(() => (preset ? data.rooms[cellKey(preset.id, cid)]?.picked ?? [] : []), [data.rooms, preset, cid]);
  const city: City | undefined = data.cities.find((c) => c.id === cid);

  const go = (url: string, i: number, price: number) => {
    trackClick('buy_click', { preset: pid, city: cid, rank: i + 1, price });
    markBuyClick();
    void openExternal(withAffiliate(url));
  };

  return (
    <main>
      <header className="pt-6 pb-3">
        <h1 className="text-[22px] font-extrabold leading-tight">{preset ? fmtDate(preset.checkIn) : ''} {city?.name} 호텔 최저가</h1>
        <p className="mt-1 text-[13px] text-[color:var(--sub)]">지금 예약 가능한 방만 · 평점 4.0↑ · {data.collectedAt} 확인 · 제휴 광고(마이리얼트립)</p>
      </header>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="날짜">
        {presets.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={pid === p.id} className="chip shrink-0" onClick={() => { setPid(p.id); trackClick('select_date', { preset: p.id }); }}>{p.label}</button>
        ))}
      </div>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="도시">
        {data.cities.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={cid === c.id} className="chip shrink-0 !px-3 !py-1.5 !min-h-[34px] !text-[13px]" onClick={() => { setCid(c.id); try { localStorage.setItem('city', c.id); } catch { /* 무시 */ } trackClick('select_city', { city: c.id }); }}>{c.name}</button>
        ))}
      </div>

      <ol className="mt-4 flex flex-col gap-2">
        {rooms.map((r, i) => (
          <li key={r.url}>
            <button type="button" onClick={() => go(r.url, i, r.priceKRW)} className="card flex w-full items-center gap-3 p-3 text-left">
              {r.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.image} alt="" className="h-[64px] w-[64px] shrink-0 rounded-xl object-cover" loading="lazy" />
              ) : <div className="h-[64px] w-[64px] shrink-0 rounded-xl bg-[color:var(--line)]" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-bold">{r.name}</p>
                <p className="mt-0.5 text-[12px] text-[color:var(--sub)]">⭐ {r.rating} ({fmtReviews(r.reviews)}){r.freeCancel ? ' · 무료취소' : ''}</p>
              </div>
              <div className="text-right">
                <p className="num text-[17px] font-extrabold text-[color:var(--accent)]">{won(r.priceKRW)}</p>
                <p className="text-[11px] text-[color:var(--sub)]">1박 · 2인</p>
              </div>
            </button>
          </li>
        ))}
        {!rooms.length && <li className="card p-4 text-[14px] text-[color:var(--sub)]">이 날짜엔 조건에 맞는 호텔이 안 잡혔어요. 다른 도시나 날짜를 눌러보세요.</li>}
      </ol>

      <p className="mt-6 text-[11px] leading-5 text-[color:var(--sub)]">가격은 {data.collectedAt}에 마이리얼트립 공개 검색에서 확인한 2인 1박 기준이고, 예약 화면 가격이 우선해요. 버튼을 누르면 마이리얼트립으로 이동하며 예약 시 제휴 수수료를 받을 수 있어요. 이 서비스는 비교 정보만 제공하고 예약·결제·취소의 당사자가 아니에요.</p>
    </main>
  );
}
