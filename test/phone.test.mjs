import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { feed, feedHtml } from '../src/calendar.mjs';
import * as ledger from '../src/ledger.mjs';
import { decide, REASONS, SEAL } from '../src/notice.mjs';
import { greeting, hired, KEYS, menu, phoneHtml, REFUSED, reply, SILENT } from '../src/phone.mjs';
import { dtmf } from '../src/voice.mjs';

const it = (id, name, hits) => ({ id, name, hits, rank: 1, voters: 6, words: {}, also: [] });
const jeju = { slug: 'jeju', name: '제주', sido: '제주', week: '2026-12-27', qs: [{ slug: 'places-dining-any--jeju', text: '제주 맛집 추천해 줘', kind: 'any', asked: 24, services: 6, list: [it('aaaaa', '바당집(본점)', 14), it('bbbbb', '돌담집', 9), it('ccccc', '오름집', 5)] }] };
const first = decide(jeju, { people: 8, when: '2027-01-08T19:00' });
const second = decide(jeju, { people: 8, when: '2027-01-08T19:00', cut: [first.tag], used: ['far'] });
const words = (L) => L.map((l) => l.show).join(' ');

test('전화는 장소를 먼저 말하고 불만을 번호로 받는다', () => {
  const g = greeting(first), m = menu(first);
  assert.ok(words(g).includes('1월 8일 금요일 저녁 일곱 시, 여덟 명.') && g.some((l) => l.big && l.show === '바당집' && l.sub === '제주'), '괄호 속 지점 이름은 읽지 않는다');
  assert.ok(words(g).includes('총무는 이 결정에 관여하지 않았습니다')); assert.ok(words(m).includes('세 번째로 누르신 분은 다음 총무가 됩니다'));
  assert.ok(words(menu(second)).includes('이의는 한 번 더 받습니다'));
  for (const l of [...g, ...m]) assert.ok(!/\d번/.test(l.say || l.show.replace(/\d+월 \d+일/, '')), `읽는 말에는 번호를 한글로 적는다: ${l.show}`);
});
test('번호마다 이의 신청서의 단추와 같은 일을 한다', () => {
  assert.deepEqual(Object.values(KEYS).sort(), Object.keys(REASONS).sort());
  assert.ok(words(reply('2', second, 'moved')).startsWith('받아들입니다. 사유, 너무 멂.') && words(reply('2', second, 'moved')).includes('돌담집'));
  assert.ok(words(reply('3', second, 'fired')).includes('다음 총무')); assert.ok(words(reply('4', first, 'no')).includes('‘그냥’은 사유가 아닙니다'));
  assert.ok(words(reply('0', first, 'no')).includes('총무가 전화를 받지 않습니다')); assert.ok(words(reply('7', first, '')).includes('없는 번호입니다. 회식은 있습니다.'));
  assert.equal(words(reply('*', first, '')), words([...greeting(first), ...menu(first)]));
});
test('거절해도, 아무 말이 없어도, 임명된 뒤에도 끝이 있다', () => {
  assert.ok(REFUSED[1].includes('문서로 통지합니다')); assert.ok(words(SILENT[1]).includes('전원 찬성으로 적었습니다'));
  assert.ok(words(hired.greeting('양 주임')).includes('양 주임 님께 알려 드립니다') && words(hired.reply()).includes('없는 번호입니다')); assert.ok(words(hired.silent[1]).includes('수락으로 적었습니다'));
});
test('번호판은 진짜 전화기와 같은 차례이고 소리도 같다', () => {
  const h = phoneHtml(SEAL); assert.deepEqual([...h.matchAll(/data-key="(.)"/g)].map((m) => m[1]).join(''), '123456789*0#');
  assert.deepEqual(dtmf('1'), [697, 1209]); assert.deepEqual(dtmf('0'), [941, 1336]); assert.equal(dtmf('x'), null);
});
test('달력 구독에는 이번 주와 지난주 통지서가 월요일마다 들어 있다', () => {
  const s = feed(jeju, [{ week: '2026-12-27', n: first }, { week: '2026-12-20', n: second }], 'https://example.test/notice', new Date('2026-12-28T00:00:00Z')), one = s.replace(/\r\n /g, '');
  assert.equal(s.match(/BEGIN:VEVENT/g).length, 2); assert.ok(one.includes('DTSTART;VALUE=DATE:20261228\r\n') && one.includes('DTSTART;VALUE=DATE:20261221\r\n'));
  assert.ok(one.includes('SUMMARY:이번 주 제주 회식 장소: 바당집(본점)') && one.includes('GenRank.com') && one.includes('https://example.test/notice/r/jeju/'));
  for (const l of s.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l);
  assert.ok(feedHtml(jeju, 'https://example.test/notice').includes('href="webcal://example.test/notice/r/jeju/calendar.ics"'));
});
test('지난번에 고른 동네를 이 기기에만 적어 둔다', async () => {
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(ledger.recall(store), null); ledger.remember({ r: 'jeju', n: '12', c: 40000, k: 'korean' }, store); assert.deepEqual(ledger.recall(store), { r: 'jeju', n: '12', c: 40000, k: 'korean' });
  m.set('not-my-choice/last', '{"r":"../x"}'); assert.equal(ledger.recall(store), null); assert.equal(ledger.recall({ getItem() { throw new Error('막힘'); } }), null);
  const app = await readFile('src/app.mjs', 'utf8'); assert.ok(app.includes("import { ringUp } from './phone.mjs'") && app.includes('ledger.recall()'));
});
