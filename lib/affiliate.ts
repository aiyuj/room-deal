// 마이리얼트립 마케팅 파트너: 마이리얼트립 주소 뒤에 mylink_id만 붙이면 제휴 어트리뷰션이 잡힌다.
// (trip-deal/lib/affiliate.ts와 같은 방식. mylink_id는 URL에 노출되는 값이라 비밀이 아님)
const MYLINK_ID = process.env.NEXT_PUBLIC_MRT_MYLINK_ID ?? '';

export function withAffiliate(url: string): string {
  try {
    const u = new URL(url);
    if (MYLINK_ID && u.hostname.endsWith('myrealtrip.com')) {
      u.searchParams.set('mylink_id', MYLINK_ID);
    }
    return u.toString();
  } catch {
    return url;
  }
}

export const isAffiliate = (url: string) => /(^|\.)myrealtrip\.com/.test(new URL(url).hostname);
