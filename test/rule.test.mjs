import test from 'node:test';
import assert from 'node:assert/strict';
import { check, examine, nextDay, signboard, tag } from '../src/rule.mjs';
import { wordsIn } from '../src/digest.mjs';
import { native, letterScript, script, spokenTime } from '../src/broadcast.mjs';
import { ics } from '../src/calendar.mjs';
import * as ledger from '../src/ledger.mjs';
import { decide } from '../src/notice.mjs';
import { committee, subject, headline, reportHtml, survey } from '../src/report.mjs';

const it = (name, hits, words = {}, also = []) => ({ id: name, name, hits, rank: 1, voters: 6, words, also });
const q = (kind, list, slug = `places-dining-${kind}--x`) => ({ slug, text: `강남 ${{ any: '', korean: '한식 ' }[kind]}맛집 추천해 줘`, kind, asked: 24, services: 6, list });
const region = (slug, qs, more = {}) => ({ slug, name: slug, sido: '서울', week: '2026-12-27', qs, ...more });
const EVE = { people: 8, when: '2027-01-08T19:00' };
const keys = (x, o = EVE) => check(x, o).map((f) => f.key);

test('간판만 보고 금방 먹는 집을 안다', () => {
  assert.equal(signboard('명동칼국수'), '국수'); assert.equal(signboard('원조국밥'), '국밥'); assert.equal(signboard('창화당 만두'), '만두'); assert.equal(signboard('성심당'), '빵');
  assert.equal(signboard('빵과 파스타'), ''); assert.equal(signboard('국수가 맛있는 갈비집'), ''); assert.equal(signboard('모담'), '');
});
test('탈락 사유와 예외', () => {
  assert.deepEqual(keys(it('가', 1, { wait: 1 })), ['wait']); assert.deepEqual(keys(it('가', 1, { wait: 1 }), { ...EVE, people: 4 }), []);
  assert.deepEqual(keys(it('나 국밥', 1)), ['menu']); assert.deepEqual(keys(it('나 국밥', 1), { ...EVE, when: '2027-01-08T12:00' }), []);
  assert.deepEqual(keys(it('다', 1, {}, ['date'])), ['date']);
  assert.deepEqual(keys(it('라', 1, { shut: 2 })), ['shut']); assert.deepEqual(keys(it('라', 1, { shut: 2 }), { ...EVE, when: '2027-01-08T12:00' }), []);
  assert.deepEqual(keys(it('마', 1, { dear: 2 }), { ...EVE, cap: 30000 }), ['dear']); assert.deepEqual(keys(it('마', 1, { dear: 2 }), { ...EVE, cap: 50000 }), []);
  assert.deepEqual(keys(it('바', 1), { ...EVE, skip: [tag('바')] }), ['last']);
});
test('일곱 명부터 룸이나 단체가 적힌 곳을 먼저 정한다. 다만 통과한 앞의 다섯 곳 안에서만', () => {
  const list = ['가', '나', '다', '라', '마', '바'].map((n, i) => it(n, 9 - i, n === '다' || n === '바' ? { room: 1 } : {}));
  assert.deepEqual(examine(list, { ...EVE, people: 6 }).order.map((r) => r.it.name), ['가', '나', '다', '라', '마', '바']);
  assert.deepEqual(examine(list, EVE).order.map((r) => r.it.name), ['다', '가', '나', '라', '마', '바']);
});
test('뜻이 다른 말은 세지 않는다', () => {
  assert.deepEqual(wordsIn('가게: 웨이팅이 길고 룸이 있어요', '가게'), ['wait', 'room']);
  assert.deepEqual(wordsIn('가게: 웨이팅이 거의 없는 편이라 편해요', '가게'), []); assert.deepEqual(wordsIn('가게: 대기 시간이 짧아요', '가게'), []);
  assert.deepEqual(wordsIn('더다이닝룸: 대기업 직원이 많이 갑니다', '더다이닝룸'), [], '간판에 든 글자는 세지 않는다');
  assert.deepEqual(wordsIn('가게: 재료 소진 시 일찍 닫습니다', '가게'), ['shut']);
});
test('쉬는 날은 주말과 관공서 공휴일', () => {
  assert.deepEqual(nextDay('2027-01-08T19:00'), { off: true, label: '1월 9일(토)', why: '주말' }); assert.equal(nextDay('2027-01-06T19:00').off, false);
  assert.equal(nextDay('2027-02-28').why, '삼일절'); assert.equal(nextDay('2026-12-31').why, '새해 첫날'); assert.equal(nextDay(''), null);
});
test('표시는 띄어쓰기를 가리지 않고 짧다', () => { assert.equal(tag('모담 이태원점'), tag('모담이태원점')); assert.match(tag('가'), /^[0-9a-z]{5}$/); assert.notEqual(tag('가'), tag('나')); });

const R = region('용산', [q('any', [it('가나 식당 (본점)', 14, { book: 2 }), it('다라집', 9)])]);
test('방송 원고는 읽는 말로 옮긴다', () => {
  assert.equal(native(24), '스물네'); assert.equal(native(20), '스무'); assert.equal(native(1), '한'); assert.equal(native(100), '100');
  assert.equal(spokenTime('2027-01-08T19:30'), '1월 8일 금요일 저녁 일곱 시 30분'); assert.equal(spokenTime(''), '');
  const L = script(decide(R, EVE)), big = L.find((l) => l.big);
  assert.equal(big.show, '가나 식당', '괄호는 읽지 않는다'); assert.ok(L.some((l) => l.say?.includes('스물네 개 가운데 열네 개'))); assert.ok(L.some((l) => l.show.includes('2차를 허가합니다')));
  assert.ok(script(decide(region('x', [q('any', [it('가', 5, { wait: 1 })])]), EVE)).some((l) => l.show.includes('모두 심사에서 탈락')), '모두 탈락했으면 통과했다고 하지 않는다');
  assert.deepEqual(script(decide(region('x', []), EVE)), []); assert.ok(letterScript('양 주임').some((l) => l.big && l.show === '양 주임'));
});
test('일정 파일은 한국 시각을 세계시로 적고 줄이 길지 않다', () => {
  const s = ics(decide(R, EVE), 'https://example.test/r/x/?n=8', new Date('2026-12-30T00:00:00Z'));
  assert.ok(s.includes('DTSTART:20270108T100000Z') && s.includes('DTEND:20270108T120000Z') && s.includes('SUMMARY:회식: 가나 식당 (본점)') && s.replace(/\r\n /g, '').includes('GenRank.com'));
  assert.ok(s.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)); assert.ok(s.endsWith('END:VCALENDAR\r\n'));
  assert.equal(ics(decide(R, { people: 8 }), ''), '', '날짜가 없으면 만들지 않는다');
});
test('회식 대장', () => {
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  ledger.add({ d: '2027-01-08T19:00', t: 'aaaaa', name: '가', place: '강남', u: '/r/x/' }, store); ledger.add({ d: '2027-01-15T19:00', t: 'bbbbb', name: '나', place: '강남', u: '/r/x/' }, store);
  ledger.add({ d: '2027-01-15T18:30', t: 'ccccc', name: '다', place: '강남', u: '/r/x/' }, store);
  assert.deepEqual(ledger.all(store).map((e) => e.t), ['ccccc', 'aaaaa'], '같은 날은 한 줄만 남긴다');
  assert.equal(ledger.lastBefore('2027-01-15T19:00', store).t, 'aaaaa'); assert.equal(ledger.lastBefore('2027-01-08T19:00', store), null);
  ledger.remove('2027-01-08T19:00', store); assert.equal(ledger.all(store).length, 1);
  m.set('not-my-choice/ledger', '{망가진'); assert.deepEqual(ledger.all(store), []); assert.deepEqual(ledger.all({ getItem() { throw new Error('막힘'); } }), []);
});

test('보고서는 센 대로만 적는다', () => {
  const rs = Array.from({ length: 6 }, (_, i) => region(`동네${i}`, [q('any', [it(`맛집${i}`, 12, i < 4 ? { wait: 1 } : {}), it(`둘째${i}`, 6)], `a--${i}`), q('korean', [it(`한식${i}`, 12, i < 5 ? { room: 2 } : {})], `k--${i}`)]));
  const s = survey(rs); assert.deepEqual([s.best.kind, s.best.n, ...s.best.count('room')], ['korean', 6, 0, 5]); assert.equal(s.firsts.length, 6); assert.equal(s.out.length, 4); assert.deepEqual(s.causes, [{ key: 'wait', short: '줄 서는 집', n: 4 }]);
  assert.equal(headline(s), '같은 동네 6곳에 물었습니다. ‘맛집’ 1등 가운데 답변에 룸이 적힌 집은 0곳, ‘한식 맛집’ 1등은 5곳입니다.');
  const h = reportHtml(s, '2026-12-27', '/'); assert.equal((h.match(/class="door open"/g) || []).length, 5); assert.equal((h.match(/class="door"/g) || []).length, 7);
  assert.ok(h.includes('/q/k--3') && h.includes('GenRank.com의 발표가 아닙니다')); assert.ok(!h.includes('바뀐 동네'));
  rs[0].prev = { week: '2026-12-20', qs: [q('any', [it('작년집', 20)], 'a--0')] }; rs[1].prev = { week: '2026-12-20', qs: rs[1].qs };
  const t = survey(rs); assert.equal(t.seen, 2); assert.deepEqual(t.moved.map((m) => [m.region.slug, m.from.it.name]), [['동네0', '작년집']]); assert.ok(reportHtml(t, '2026-12-27', '/').includes('회식 장소가 바뀐 동네 1곳'));
});
test('위원회 기록은 확실한 것만 센다', () => {
  const regions = { a: { '2026-12-13': { x: '가', y: '나', z: null }, '2026-12-20': { x: '가', y: '가', z: null }, '2026-12-27': { x: '다', y: '가' } }, b: { '2026-12-20': { x: null, y: null }, '2026-12-27': { x: '라', y: '라', z: '라' } }, c: { '2026-12-27': { x: '마' } } };
  const c = committee({ regions }); // 셋째 표결만 만장일치다. 이름 없는 것끼리는 같다고도 바뀌었다고도 하지 않는다
  assert.deepEqual(c, { votes: 5, agree: 1, again: 7, changed: 4, weeks: 3, regions: 2 }); assert.equal(committee(null), null); assert.equal(committee({ regions: {} }), null);
  const s = survey([R], { regions }); assert.match(subject(s), /5번 가운데 1번/); assert.match(headline(s), /동네 2곳의 맛집을 세 주 동안 물었습니다/); const h = reportHtml(s, '2026-12-27', '/'); assert.ok(h.includes('7번 가운데 적어도 4번'));
  assert.match(subject(survey([R], { regions: { a: regions.a } })), /3번 물어도 의견이 같지 않았습니다/);
});
test('견줄 동네가 모자라면 맛집 1등 심사만 싣는다', () => { const s = survey([R]); assert.equal(s.best, null); assert.match(headline(s), /1곳 가운데 0곳/); assert.ok(!reportHtml(s, '2026-12-27', '/').includes('class="door')); });
