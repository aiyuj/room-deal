import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

const SITE = 'https://room-deal.vercel.app';
// 이름 일치: 이 title ↔ 앱인토스 콘솔 한글명 "빈방 최저가"
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: '빈방 최저가', template: '%s | 빈방 최저가' },
  description: '크리스마스·연말·이번 주말, 지금 예약 가능한 호텔 빈방을 도시별로 싼 순서로 보여줘요. 서울·부산·제주·강릉·속초·경주·여수·인천, 평점 4.0 이상만.',
  openGraph: { title: '빈방 최저가', description: '크리스마스·연말·주말, 지금 남은 호텔 방 최저가', type: 'website', locale: 'ko_KR', siteName: '빈방 최저가', url: '/', images: [{ url: '/brand/thumbnail.png', width: 1932, height: 828 }] },
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#f6f7fb' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="mx-auto min-h-dvh max-w-[520px] px-4 pb-10">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
