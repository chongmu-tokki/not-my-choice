import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { head, META } from '../src/head.mjs';
import { alsoHtml, decide, noticeHtml } from '../src/notice.mjs';
import { USUAL } from '../src/rule.mjs';
import * as trouble from '../src/trouble.mjs';

const it = (name, hits) => ({ id: name, name, hits, rank: 1, voters: 6, words: {}, also: [] });
const q = (kind, text, list) => ({ slug: `places-dining-${kind}--jeju`, text, kind, asked: 24, services: 6, list });
const jeju = { slug: 'jeju', name: '제주', sido: '제주', week: '2026-12-27', qs: [q('any', '제주 맛집 추천해 줘', [it('바당집', 14)]), q('korean', '제주 한식 맛집 추천해 줘', [it('돌담집', 9)]), q('western', '제주 양식 맛집 추천해 줘', [])] };
const at = { site: 'https://example.test/notice', base: '/notice/', v: '0a1b2c3d', week: jeju.week };
const all = decide(jeju, USUAL), food = decide(jeju, { only: 'korean', ...USUAL });
const metas = [META.home(all), META.region(all), META.food(food), META.report('조사 결과 한 줄'), META.rule()];

test('페이지마다 제목, 설명, 정식 주소, 공유 그림이 다르다', () => {
  const heads = metas.map((m) => head(m, at));
  for (const re of [/<title>(.+?)<\/title>/, /<meta name="description" content="(.+?)">/, /<link rel="canonical" href="(.+?)">/, /<meta property="og:url" content="(.+?)">/, /<meta property="og:image" content="(.+?)">/]) {
    assert.equal(new Set(heads.map((h) => re.exec(h)[1])).size, metas.length, String(re));
  }
  assert.ok(heads[2].includes('<title>제주 한식 회식: 돌담집 | 제가 고른 거 아닙니다</title>') && heads[2].includes('<link rel="canonical" href="https://example.test/notice/r/jeju/korean/">'));
  assert.ok(heads[2].includes('답변 24개 가운데 9개에 나온 돌담집으로') && heads[2].includes('/og/jeju-korean.jpg'));
});
test('모든 페이지가 휴대폰 폭에 맞춰 열린다', async () => {
  for (const m of metas) assert.ok(head(m, at).includes('<meta name="viewport" content="width=device-width,initial-scale=1">'));
  assert.match(await readFile('src/style.css', 'utf8'), /@media \(min-width:900px\)/, '좁은 화면이 기본이고 넓은 화면을 덧붙인다');
});
test('따옴표가 든 이름도 태그를 깨지 않는다', () => {
  const n = decide({ ...jeju, qs: [q('any', '제주 맛집 추천해 줘', [it('"큰"</title><b>집', 3)])] }, USUAL), h = head(META.region(n), { ...at, q: n.q });
  assert.ok(!h.includes('<b>집') && h.includes('&quot;큰&quot;')); assert.ok(h.includes('https://www.genrank.com/ko-kr/q/places-dining-any--jeju'), '근거가 된 질문을 가리킨다');
});
test('음식별 통지서로 가는 링크는 페이지가 있는 것만 단다', () => {
  assert.equal(alsoHtml(jeju, '', '/'), '제주의 다른 통지서: <a href="/r/jeju/korean/">한식</a>'); assert.equal(alsoHtml(jeju, 'korean', '/'), '제주의 다른 통지서: <a href="/r/jeju/">전체</a>');
  assert.equal(alsoHtml({ ...jeju, qs: jeju.qs.slice(0, 1) }, '', '/'), '');
});
test('막혀도 빈 화면을 두지 않는다', async () => {
  assert.ok(noticeHtml(decide({ ...jeju, qs: [] }, USUAL), jeju.week).includes('제주에서는 이번 주 답변에 나온 식당이 없습니다'), '빈 결과');
  assert.ok(trouble.waitingHtml().includes('가져오는 중입니다') && trouble.PATIENCE <= 10000, '느린 응답'); assert.ok(trouble.brokenHtml().includes('id="again"'), '끊기면 다시 가져오는 단추를 준다');
  assert.ok(trouble.behind('제주', '12월 20일 주').includes('12월 20일 주 자료입니다')); assert.ok(trouble.late('12월 13일 주').includes('마지막으로 받은 12월 13일 주'));
  const app = await readFile('src/app.mjs', 'utf8'); for (const f of ['waitingHtml()', 'brokenHtml()', 'behind(', 'late(', 'AbortSignal.timeout(PATIENCE)', 'NO_COPY']) assert.ok(app.includes(f), f);
});
