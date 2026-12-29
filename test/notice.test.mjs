import test from 'node:test';
import assert from 'node:assert/strict';
import { candidates, chatText, dateLine, decide, eun, howHtml, iga, noticeHtml, ro, where, won } from '../src/notice.mjs';
import { digest, linesAbout } from '../src/digest.mjs';
import { regionData, nationalNames } from '../src/region.mjs';
import { result } from './fake-api.mjs';

const W = '2026-12-27';
const REGION = { slug: 'seoul-gangnam', name_ko: '강남구', leaves: [] };
const slugs = ['places-dining--seoul-gangnam', 'places-dining-korean--seoul-gangnam', 'places-dining-japanese--seoul-gangnam', 'places-cafes--seoul-gangnam', 'places-dining--seoul-gangnam--date-dining'];
const region = regionData(REGION, '서울', slugs.map((s) => result(s, W)), nationalNames([result('dining-best-family-gathering', W)]));

test('조사는 끝소리를 따른다', () => {
  assert.equal(eun('을지다락'), '을지다락은'); assert.equal(eun('우래옥 강남점(역삼)'), '우래옥 강남점(역삼)은');
  assert.equal(iga('가보자'), '가보자가'); assert.equal(ro('서울'), '서울로'); assert.equal(ro('마포옥'), '마포옥으로');
  assert.equal(iga('창고43'), '창고43이'); assert.equal(iga('1992'), '1992가');
});
test('날짜와 금액', () => {
  assert.equal(dateLine('2026-12-31T19:00'), '12월 31일(목) 저녁 7시'); assert.equal(dateLine('2027-01-05T12:30'), '1월 5일(화) 낮 12시 30분');
  assert.equal(dateLine(''), null); assert.equal(won(240000), '240,000');
});
test('답변 수를 센다', () => {
  const d = digest(result('places-dining--x', W));
  assert.equal(d.asked, 24); assert.equal(d.services, 6);
  assert.ok(d.list[0].hits > d.list[1].hits && d.list[1].hits > d.list[2].hits);
  assert.equal(d.list[0].words.wait, 5, '빈 답변은 세지 않는다'); assert.equal(d.list[1].words.wait, undefined, '옆 식당 이야기를 섞지 않는다');
  assert.equal(linesAbout('1. 가게\n설명\n2. 나게\n설명2', '가게', ['가게', '나게']), '1. 가게\n설명');
});
test('답변 글은 자료에 남기지 않는다', () => { assert.ok(!JSON.stringify(region).includes('권합니다')); });
test('다른 질문에도 나온 식당을 안다', () => {
  const it = region.qs[0].list.find((x) => x.name === '견본네');
  assert.deepEqual(it.also, ['date', 'dining-best-family-gathering']);
});
test('동네는 질문에 적힌 말로 부른다', () => {
  const r = result('places-dining--x', W); r.question.text = '둔산 맛집 추천해 줘';
  const d = regionData({ slug: 'x', name_ko: '서구', leaves: [] }, '대전광역시', [r]);
  assert.equal(d.name, '둔산'); assert.equal(d.area, '서구'); assert.equal(where(d), '대전 둔산');
  assert.equal(where(region), '서울 강남'); assert.equal(where({ sido: '제주', name: '제주' }), '제주');
});
test('같은 부탁은 한 번만 한다', () => {
  const r = structuredClone(region); r.qs = r.qs.slice(0, 1); r.qs[0].list[0].also = ['date', 'dining-best-date-dining', 'dining-best-general-2'];
  const { notes } = decide(r, {}); assert.equal(notes.filter((n) => n.includes('마주 앉는')).length, 1); assert.ok(notes.some((n) => n.includes('기다리는 시간')));
});
test('음식을 고르면 그 질문만 본다', () => {
  assert.ok(candidates(region).length > candidates(region, 'korean').length);
  assert.ok(candidates(region, 'korean').every((c) => c.q.kind === 'korean'));
});
test('이의 신청은 두 번까지, 같은 식당이 다시 나오지 않는다', () => {
  const names = [0, 1, 2, 3].map((step) => decide(region, { step }).it.name);
  assert.equal(new Set(names.slice(0, 3)).size, 3); assert.equal(names[3], names[2]);
  assert.equal(decide(region, { step: 0 }).last, false); assert.equal(decide(region, { step: 2 }).last, true);
});
test('통지서에 출처와 측정 주가 있고 태그가 새지 않는다', () => {
  const bad = structuredClone(region); bad.qs[0].list[0].name = '<img src=x onerror=1>'; bad.qs[0].list[0].hits = 24;
  const html = noticeHtml(decide(bad, { people: 8, cap: 30000, when: '2026-12-31T19:00' }), W);
  assert.ok(!html.includes('<img')); assert.ok(html.includes('출처: <a href="https://www.genrank.com"')); assert.ok(html.includes('측정 12월 27일 주')); assert.ok(html.includes('모두 240,000원'));
});
test('단톡방 글', () => {
  const t = chatText(decide(region, { people: 8, cap: 30000 }), W, 'https://x/');
  assert.ok(t.includes('제가 고른 거 아닙니다.')); assert.ok(t.includes('2차(가실 분만): 견본커피')); assert.ok(t.includes('GenRank.com'));
});
test('자료가 빈 동네', () => { const n = decide({ ...region, qs: [] }, {}); assert.ok(n.empty); assert.ok(noticeHtml(n, W).includes('통지할 곳이 없습니다')); assert.equal(chatText(n, W, ''), ''); });
test('아래 설명은 고른 동네와 음식을 따라간다', () => {
  const r = structuredClone(region); r.name = '서면'; for (const q of r.qs) q.text = q.text.replace('강남', '서면');
  const all = howHtml(r), one = howHtml(r, 'korean');
  assert.ok(all.includes('서면의 질문')); assert.ok(!all.includes('강남')); assert.ok(one.includes('질문 1개를 씁니다'));
  assert.equal(howHtml({ ...region, qs: [] }), '');
});
