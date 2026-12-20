// 앱인토스 애널리틱스 래퍼.
// Analytics는 토스 웹뷰 밖(일반 웹)에서 getDeploymentId 등 런타임 상수가 없어 throw한다.
// 웹 타깃에서 앱이 죽지 않도록 try/catch로 감싼다. (앱인토스에선 정상 동작)
// 일반 웹(Vercel 배포)에서는 대신 @vercel/analytics로 방문·이벤트 데이터를 수집한다.
import { Analytics } from '@apps-in-toss/web-framework';
import { track } from '@vercel/analytics';

type LogParams = Record<string, string | number | boolean | null | undefined>;
type VercelParams = Record<string, string | number | boolean>;

function cleanParams(params?: LogParams): VercelParams {
  const cleaned: VercelParams = {};
  if (!params) return cleaned;
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export function trackScreen(name?: string, params?: LogParams): void {
  try {
    void Analytics.screen(name ? { log_name: name, ...params } : params)?.catch(() => {});
  } catch {
    /* 토스 환경이 아니면 무시 */
  }

  try {
    track('screen_view', { screen_name: name ?? '', ...cleanParams(params) });
  } catch {
    /* Vercel Analytics 미사용 환경이면 무시 */
  }
}

export function trackClick(name: string, params?: LogParams): void {
  try {
    void Analytics.click({ log_name: name, ...params })?.catch(() => {});
  } catch {
    /* 토스 환경이 아니면 무시 */
  }

  try {
    track(name, cleanParams(params));
  } catch {
    /* Vercel Analytics 미사용 환경이면 무시 */
  }
}
