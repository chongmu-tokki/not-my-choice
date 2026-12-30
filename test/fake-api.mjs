// 시험용 가짜 API. 식당 이름과 답변은 모두 지어낸 것이다.
import { createServer } from 'node:http';

export const KEY = 'grk_test';
const MODELS = ['a', 'b', 'c', 'd', 'e', 'f'];
const REGIONS = [
  { id: 1, slug: 'seoul', level: 'sido', parent_id: null, name_ko: '서울특별시', leaves: [] },
  { id: 2, slug: 'seoul-gangnam', level: 'sigungu', parent_id: 1, name_ko: '강남구', leaves: ['places-dining', 'places-dining-korean', 'places-dining-japanese', 'places-cafes'] },
  { id: 3, slug: 'busan', level: 'sido', parent_id: null, name_ko: '부산광역시', leaves: ['places-dining'] },
  { id: 4, slug: 'jeju', level: 'sido', parent_id: null, name_ko: '제주특별자치도', leaves: ['services-moving'] }
];
const NAMES = { any: ['견본네', '예시집', '표본 식당'], korean: ['견본솥밥', '예시네 갈비'], japanese: ['견본 이자카야', '예시스시'], cafe: ['견본커피', '예시로스터리'], date: ['예시스시', '견본네'], national: ['견본네', '없는집'] };
const HITS = [9, 6, 3];
const CALL = { 'seoul-gangnam': '강남', busan: '부산' };
const FOOD = { any: '맛집', korean: '한식 맛집', japanese: '일식 맛집', cafe: '카페', date: '소개팅 맛집' };

export function result(slug, week) {
  const kind = slug.includes('date') ? 'date' : slug.startsWith('places-cafes') ? 'cafe' : /korean/.test(slug) ? 'korean' : /japanese/.test(slug) ? 'japanese' : slug.includes('--') ? 'any' : 'national';
  const names = NAMES[kind];
  const entities = names.map((name, i) => ({ id: `${slug}/${i}`, slug: `${slug}-${i}`, name }));
  const cells = names.flatMap((_, i) => MODELS.map((m, j) => ({ model_id: m, entity_id: `${slug}/${i}`, trials: 4, mentions: Math.max(0, Math.min(4, Math.ceil((HITS[i] - j) / 2))), mean_rank: i + 1, cited: false })));
  const text = names.map((n, i) => `${i + 1}. **${n}**\n${i ? '가격대가 있는 편입니다.' : '웨이팅이 길어 예약을 권합니다. 룸이 있습니다.'}`).join('\n\n');
  return { question: { id: slug, slug, text: FOOD[kind] ? `${CALL[slug.split('--')[1]] || slug} ${FOOD[kind]} 추천해 줘` : `${slug} 추천해 줘`, status: 'active', region_id: null, topic: null, categories: [] }, week_start: week, models: MODELS.map((model_id) => ({ model_id })), responses: MODELS.map((model_id, i) => ({ model_id, status: i ? 'ok' : 'empty', response_text: i ? text : '' })), cells_4w: { cells }, entities };
}

// 일곱 주의 기록. 맨 앞 주는 AI별 칸이 없던 때라 model_id가 null이다.
// 처음 세 주는 예시집을 여섯, 견본네를 둘이 말했고, 다음 세 주는 견본네를 여섯, 예시집을 하나가 말했다.
export function history(slug, week) {
  const names = NAMES.any, day = (n) => new Date(Date.parse(week) - n * 7 * 864e5).toISOString().slice(0, 10);
  const cell = (week_start, e, model_id, mentioned, rank) => ({ week_start, entity_id: `${slug}/${e}`, model_id, mentioned, rank: mentioned ? rank : null });
  const points = [5, 4, 3, 2, 1, 0].flatMap((n) => MODELS.flatMap((m, j) => [cell(day(n), 0, m, n < 3 || j < 2, 1), cell(day(n), 1, m, n > 2 || j < 1, 2)]));
  return { question: { slug, status: 'active' }, entities: names.map((name, i) => ({ id: `${slug}/${i}`, slug: `${slug}-${i}`, name })), points: [cell(day(6), 2, null, true, 1), ...points] };
}

export async function fakeApi({ week = '2026-12-27', quotaAfter = Infinity, busyFirst = false } = {}) {
  const log = []; let asked = 0, busy = busyFirst;
  const server = createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); const p = u.pathname.replace('/api/v2', '');
    log.push(p + u.search);
    const send = (code, body, head = {}) => { res.writeHead(code, { 'content-type': 'application/json', ...head }); res.end(JSON.stringify(body)); };
    if (req.headers.authorization !== `Bearer ${KEY}`) return send(401, { error: 'no key', code: 'UNAUTHORIZED' });
    if (u.searchParams.get('language') !== 'ko') return send(400, { error: 'language', code: 'BAD_REQUEST' });
    if (busy) { busy = false; return send(429, { error: 'slow down', code: 'RATE_LIMITED' }, { 'retry-after': '1' }); }
    if (p === '/runs') return send(200, { runs: [{ week_start: '2027-01-03', status: 'running' }, { week_start: week, status: 'completed' }, { week_start: '2026-12-20', status: 'completed' }] });
    if (p === '/regions') return send(200, { regions: REGIONS.map((r) => ({ ...r, leaves: r.leaves.map((key) => ({ key, published: true, weeks_measured: 4 })) })) });
    if (p === '/questions/results') {
      const slugs = u.searchParams.get('slugs').split(',');
      if (slugs.length > 50) return send(400, { error: 'too many', code: 'BAD_REQUEST' });
      if (asked + slugs.length > quotaAfter) return send(429, { error: 'quota', code: 'QUOTA_EXCEEDED' });
      const region = u.searchParams.get('region_id');
      const ok = slugs.filter((s) => (region ? s.includes(`--${region}`) : !s.includes('--')) && !(region === 'busan' && s.includes('date')));
      asked += ok.length;
      return send(200, { results: ok.map((s) => result(s, week)), missing: slugs.filter((s) => !ok.includes(s)), unchanged: [] });
    }
    const h = /^\/questions\/(places-dining--([a-z-]+))\/history$/.exec(p);
    if (h && h[2] === u.searchParams.get('region_id')) return send(200, history(h[1], week));
    return send(404, { error: 'no route', code: 'NOT_FOUND' });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/api/v2`, log, close: () => new Promise((r) => server.close(r)) };
}
