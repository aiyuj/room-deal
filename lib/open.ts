'use client';
// 토스 웹뷰 안에서는 openURL(기본 브라우저로 열기), 일반 웹에서는 새 탭.
export async function openExternal(url: string): Promise<void> {
  const inToss = typeof window !== 'undefined' && 'ReactNativeWebView' in window;
  if (inToss) {
    try {
      const { openURL } = await import('@apps-in-toss/web-framework');
      await openURL(url);
      return;
    } catch {
      /* 폴백 */
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
