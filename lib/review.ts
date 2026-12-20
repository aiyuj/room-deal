// 리뷰 요청: 기분 좋은 순간에만. 같은 기기엔 7일 간격, 최대 3번.
// 토스 정책상 호출해도 화면이 안 뜰 수 있고, 이미 리뷰한 사용자에겐 생략된다 (문서: Review.request, 토스앱 5.253+).
import { Review } from "@apps-in-toss/web-framework";
import { trackClick } from "./analytics";

const KEY = "review_ask";
const GAP_MS = 7 * 86_400_000;
const MAX = 3;

type State = { n: number; last: number };

export function readState(raw: string | null): State {
  try { const s = raw ? JSON.parse(raw) : {}; return { n: Number(s.n) || 0, last: Number(s.last) || 0 }; } catch { return { n: 0, last: 0 }; }
}
export function shouldAsk(s: State, now: number): boolean {
  return s.n < MAX && now - s.last >= GAP_MS;
}

export async function maybeRequestReview(reason: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* 무시 */ }
  const st = readState(raw);
  const now = Date.now();
  if (!shouldAsk(st, now)) return false;
  try {
    const sup = (Review as unknown as { request: { isSupported?: () => boolean } }).request.isSupported;
    if (typeof sup === "function" && !sup()) return false;
    await Review.request();
    try { localStorage.setItem(KEY, JSON.stringify({ n: st.n + 1, last: now })); } catch { /* 무시 */ }
    trackClick("review_requested", { n: st.n + 1, reason });
    return true;
  } catch {
    return false; // 토스 밖(일반 웹)·미지원 버전
  }
}

// 외부 구매 페이지로 갔다가 돌아온 사용자: 구매 클릭 후 30분 안에 앱이 다시 보이면 한 번 요청
const BUY_KEY = "buy_at";
export function markBuyClick(): void { try { sessionStorage.setItem(BUY_KEY, String(Date.now())); } catch { /* 무시 */ } }
export function returnedAfterBuy(now: number, raw: string | null): boolean {
  const t = Number(raw); return Number.isFinite(t) && t > 0 && now - t < 30 * 60_000;
}
export function watchReturnAfterBuy(): () => void {
  if (typeof document === "undefined") return () => {};
  const onVis = () => {
    if (document.visibilityState !== "visible") return;
    let raw: string | null = null;
    try { raw = sessionStorage.getItem(BUY_KEY); } catch { /* 무시 */ }
    if (!returnedAfterBuy(Date.now(), raw)) return;
    try { sessionStorage.removeItem(BUY_KEY); } catch { /* 무시 */ }
    setTimeout(() => { void maybeRequestReview("return_after_buy"); }, 1500);
  };
  document.addEventListener("visibilitychange", onVis);
  return () => document.removeEventListener("visibilitychange", onVis);
}
