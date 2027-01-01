// 빈방 최저가 수집기 — 마이리얼트립 공개 MCP searchStays(국내). 키 없음, 호출 간격 4초, 429면 대기.
// 도시 × 날짜마다 1~3페이지를 긁어 가격순으로 정렬해 저장한다. 결과는 "지금 예약 가능한 방"만 온다.
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';

const MCP_URL = 'https://mcp-servers.myrealtrip.com/mcp';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const CITIES = [
  { id: 'seoul', name: '서울', kw: '서울' },
  { id: 'busan', name: '부산', kw: '부산 호텔' },
  { id: 'jeju', name: '제주', kw: '제주 호텔' },
  { id: 'gangneung', name: '강릉', kw: '강릉' },
  { id: 'sokcho', name: '속초', kw: '속초' },
  { id: 'gyeongju', name: '경주', kw: '경주' },
  { id: 'yeosu', name: '여수', kw: '여수 호텔' },
  { id: 'incheon', name: '인천', kw: '인천 호텔' },
];
export const PAGES = 3;
export const MIN_RATING = 4.0;
export const MIN_REVIEWS = 50;

let last = 0;
async function callTool(name, args) {
  for (let attempt = 0; ; attempt++) {
    const wait = last + 4000 - Date.now(); if (wait > 0) await sleep(wait); last = Date.now();
    const res = await fetch(MCP_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method: 'tools/call', params: { name, arguments: args } }), signal: AbortSignal.timeout(60000) });
    if (res.status === 429 && attempt < 3) { await sleep(20000 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`MCP ${name} HTTP ${res.status}`);
    const json = await res.json();
    const text = json.result?.content?.[0]?.text; if (!text) throw new Error(`MCP ${name}: empty`);
    return JSON.parse(text);
  }
}

// 위젯 트리 → {name, rating, reviews, priceKRW, freeCancel, image, url}
export function parseStays(result) {
  const out = [];
  const items = result?.widget?.children ?? [];
  for (const it of items) {
    const acc = { texts: [], badges: [], image: null, url: null };
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach(walk);
      if (n.type === 'Text' && n.value) acc.texts.push(String(n.value));
      if (n.type === 'Badge' && n.label) acc.badges.push(String(n.label));
      if (n.type === 'Image' && n.src && !acc.image) acc.image = n.src;
      if (n.onClickAction?.url && !acc.url) acc.url = n.onClickAction.url;
      for (const v of Object.values(n)) if (v && typeof v === 'object') walk(v);
    };
    walk(it);
    const name = acc.texts[0]; if (!name || !acc.url) continue;
    const star = acc.texts.map((t) => t.match(/⭐\s*([\d.]+)\s*\(([\d,]+)\)/)).find(Boolean);
    const price = acc.texts.map((t) => t.match(/([\d,]+)원\s*\/\s*박/)).find(Boolean);
    if (!price) continue;
    out.push({ name, rating: star ? Number(star[1]) : null, reviews: star ? Number(star[2].replace(/,/g, '')) : 0,
      priceKRW: Number(price[1].replace(/,/g, '')), freeCancel: acc.badges.includes('무료취소'), image: acc.image, url: acc.url.split('?')[0] });
  }
  return out;
}

export function pickRooms(rows, n = 8) {
  const seen = new Set();
  return rows.filter((r) => (r.rating ?? 0) >= MIN_RATING && r.reviews >= MIN_REVIEWS && r.priceKRW > 0)
    .sort((a, b) => a.priceKRW - b.priceKRW).filter((r) => (seen.has(r.url) ? false : (seen.add(r.url), true))).slice(0, n);
}

// 날짜 프리셋: 크리스마스(12/24·12/25)·연말(12/31)·다가오는 주말(토 체크인). 지난 날짜는 뺀다.
export function datePresets(now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 3600_000); const y = kst.getUTCFullYear();
  const ymd = (d) => d.toISOString().slice(0, 10);
  const today = ymd(kst);
  const sat = new Date(kst); sat.setUTCDate(sat.getUTCDate() + ((6 - sat.getUTCDay() + 7) % 7 || 7));
  const list = [
    { id: 'xmas-eve', label: '12/24 이브', checkIn: `${y}-12-24` },
    { id: 'xmas', label: '12/25 크리스마스', checkIn: `${y}-12-25` },
    { id: 'nye', label: '12/31 연말', checkIn: `${y}-12-31` },
    { id: 'weekend', label: `이번 주말 ${sat.getUTCMonth() + 1}/${sat.getUTCDate()}`, checkIn: ymd(sat) },
  ].filter((p) => p.checkIn >= today);
  const uniq = new Map(); for (const p of list) if (!uniq.has(p.checkIn)) uniq.set(p.checkIn, p);
  return [...uniq.values()].map((p) => { const o = new Date(p.checkIn + 'T00:00:00Z'); o.setUTCDate(o.getUTCDate() + 1); return { ...p, checkOut: ymd(o) }; });
}

export async function collect({ cities = CITIES, presets = datePresets(), pages = PAGES } = {}) {
  const rooms = {};
  for (const d of presets) for (const c of cities) {
    const rows = [];
    for (let page = 1; page <= pages; page++) {
      try {
        const r = await callTool('searchStays', { keyword: c.kw, checkIn: d.checkIn, checkOut: d.checkOut, adultCount: 2, isDomestic: true, size: 40, page });
        const parsed = parseStays(r); rows.push(...parsed); if (parsed.length === 0) break;
      } catch (e) { console.error(`${c.id} ${d.id} p${page}: ${e.message}`); break; }
    }
    rooms[`${d.id}:${c.id}`] = { picked: pickRooms(rows), scanned: rows.length };
    console.error(`${d.id} ${c.id}: scanned ${rows.length}, picked ${rooms[`${d.id}:${c.id}`].picked.length}`);
  }
  // collectedAt: KST "YYYY-MM-DD HH:MM" — 3시간마다 갱신, 화면(liveRooms)은 문자열 비교로 최신 판별
  return { collectedAt: new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 16).replace('T', ' '), presets, cities: cities.map(({ id, name }) => ({ id, name })), rooms };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const smoke = process.argv.includes('--smoke');
  const data = await collect(smoke ? { cities: CITIES.slice(0, 2), presets: datePresets().slice(0, 1), pages: 2 } : {});
  mkdirSync('data', { recursive: true });
  const out = smoke ? 'data/rooms.smoke.json' : 'data/rooms.json';
  writeFileSync(out, JSON.stringify(data, null, 1));
  console.error('wrote', out, Object.keys(data.rooms).length, 'cells');
}
