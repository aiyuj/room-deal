import raw from '@/data/rooms.json';
import type { RoomsData } from '@/lib/types';
import { Home } from '@/components/Home';
import { ScreenView } from '@/components/ScreenView';
import { cheapestByCity, fmtDate, won } from '@/lib/rooms';

const data = raw as unknown as RoomsData;

export default function Page() {
  const first = data.presets[0];
  const summary = first ? cheapestByCity(first.id) : [];
  return (
    <>
      <ScreenView logName="home" />
      <Home data={data} />
      {/* 검색엔진용 정적 요약 (화면엔 작게) */}
      {first && (
        <section className="mt-8">
          <h2 className="text-[13px] font-bold text-[color:var(--sub)]">{fmtDate(first.checkIn)} 도시별 빈방 최저가</h2>
          <ul className="mt-1 text-[12px] text-[color:var(--sub)]">
            {summary.map(({ city, room }) => <li key={city.id}>{city.name}: {room ? `${won(room.priceKRW)} (${room.name})` : '-'}</li>)}
          </ul>
        </section>
      )}
    </>
  );
}
