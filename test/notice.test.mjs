import test from 'node:test';
import assert from 'node:assert/strict';
import { boss, candidates, chatText, dateLine, decide, eun, handUrl, howHtml, iga, letterHtml, letterText, nextUp, noticeHtml, placeUrl, PRICE, ro, where, won } from '../src/notice.mjs';
import { fare } from '../src/fare.mjs';
import { digest, linesAbout } from '../src/digest.mjs';
import { regionData, nationalNames } from '../src/region.mjs';
import { tag } from '../src/rule.mjs';
import { result } from './fake-api.mjs';

const W = '2026-12-27';
const REGION = { slug: 'seoul-gangnam', name_ko: '강남구', leaves: [] };
const slugs = ['places-dining--seoul-gangnam', 'places-dining-korean--seoul-gangnam', 'places-dining-japanese--seoul-gangnam', 'places-cafes--seoul-gangnam', 'places-dining--seoul-gangnam--date-dining'];
const region = regionData(REGION, '서울', slugs.map((s) => result(s, W)), nationalNames([result('dining-best-family-gathering', W)]));
const EVE = { people: 8, when: '2027-01-08T19:00' };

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
test('음식을 고르면 그 질문만 본다', () => {
  assert.ok(candidates(region).length > candidates(region, 'korean').length);
  assert.ok(candidates(region, 'korean').every((c) => c.q.kind === 'korean'));
});
test('같은 부탁은 한 번만 한다', () => {
  const r = structuredClone(region); r.qs = r.qs.slice(0, 1); r.qs[0].list = r.qs[0].list.slice(0, 1); r.qs[0].list[0].also = ['date', 'dining-best-date-dining', 'dining-best-general-2'];
  const { notes } = decide(r, {}); assert.equal(notes.filter((n) => n.text.includes('마주 앉는')).length, 1); assert.ok(notes.some((n) => n.text.includes('기다리는 시간') && n.href.endsWith('/q/dining-best-general-2')));
});
test('심사 경과에 이름, 사유, 답변 수가 남는다', () => {
  const n = decide(region, EVE);
  assert.equal(n.it.name, '예시네 갈비'); assert.equal(n.none, false);
  assert.deepEqual(n.log.map((r) => [r.name, r.state]), [['견본 이자카야', '탈락'], ['견본네', '탈락'], ['견본솥밥', '탈락']]);
  assert.match(n.log[0].text, /‘웨이팅’\. 다 같이 줄을/); assert.ok(!n.log[2].text.includes('줄을 설'), '같은 설명은 한 번만 붙인다');
  const h = noticeHtml(n, W); assert.ok(h.includes('심사 경과') && h.includes('답변 24개 가운데 20개') && h.includes('/q/places-dining-japanese--seoul-gangnam'));
});
test('모두 탈락하면 가장 많이 나온 곳으로 정한다', () => {
  const n = decide(region, { ...EVE, cap: 30000 }); assert.equal(n.none, true); assert.equal(n.it.name, '견본 이자카야'); assert.match(n.order, /모두 탈락/);
});
test('이의 신청은 두 번까지, 같은 식당이 다시 나오지 않는다', () => {
  const cut = [], seen = [];
  for (let i = 0; i < 4; i++) { const n = decide(region, { ...EVE, cut, used: cut.map(() => 'far'), by: ['양 주임'] }); seen.push(n.it.name); cut.push(n.tag); }
  assert.equal(new Set(seen.slice(0, 3)).size, 3); assert.equal(seen[3], seen[2]);
  const n = decide(region, { ...EVE, cut: cut.slice(0, 2), used: ['far', 'full'], by: ['양 주임', ''] });
  assert.equal(n.step, 2); assert.equal(n.log.filter((r) => r.state === '취소').length, 2);
  const h = noticeHtml(n, W); assert.ok(h.includes('재결정(3차)') && h.includes('양 주임: 너무 멂. 받아들임.') && h.includes('이름 없음: 예약이 꽉 참. 받아들임.'));
});
test('지난번에 간 곳은 심사 경과에 꼭 적힌다', () => {
  const r = structuredClone(region); r.qs.push({ ...structuredClone(r.qs[0]), kind: 'western', list: ['가', '나', '다', '라'].map((x, i) => ({ id: x, name: `줄 서는 집 ${x}`, hits: 24, rank: 1 + i, voters: 6, words: { wait: 3 } })) });
  const first = decide(r, EVE), n = decide(r, { ...EVE, skip: [first.tag] });
  assert.notEqual(n.it.name, first.it.name); assert.ok(noticeHtml(n, W).includes('지난번 회식에 나온 곳'));
});
test('새 주가 되어도 이미 통지한 곳은 바뀌지 않는다', () => {
  const t = tag('표본 식당'), old = decide(region, { ...EVE, pin: t, week: '2026-12-20' }), same = decide(region, { ...EVE, pin: t, week: W });
  assert.equal(old.it.name, '표본 식당'); assert.equal(old.kept, true); assert.match(old.order, /12월 20일 주 자료로 정해 이미 통지한 곳/);
  assert.equal(same.kept, false); assert.notEqual(same.it.name, '표본 식당');
});
test('지난주와 결정이 달라지면 적는다', () => {
  const r = structuredClone(region), qs = structuredClone(region.qs); qs[0].list = [{ id: 'x', name: '작년집', hits: 24, rank: 1, voters: 6 }]; r.prev = { week: '2026-12-20', qs };
  const n = decide(r, EVE); assert.deepEqual(n.moved, { id: 'x', name: '작년집', week: '2026-12-20' }); assert.match(n.notes[0].text, /^12월 20일 주 자료로는 작년집이었습니다/); assert.equal(n.notes[0].href, placeUrl('x'));
  assert.equal(decide({ ...region, prev: { week: '2026-12-20', qs: region.qs } }, EVE).moved, null);
  assert.equal(decide(r, { ...EVE, cut: [n.tag] }).moved, null, '이의 신청으로 바뀐 것은 세지 않는다');
});
test('2차는 다음 날이 쉬는 날일 때만', () => {
  const fri = noticeHtml(decide(region, EVE), W), wed = noticeHtml(decide(region, { ...EVE, when: '2027-01-06T19:00' }), W);
  assert.ok(fri.includes('허가. 다음 날 1월 9일(토)은 쉬는 날(주말)') && fri.includes('2차를 허가합니다')); assert.ok(wed.includes('불허. 다음 날 1월 7일(목)은 출근하는 날') && wed.includes('2차는 허가하지 않습니다'));
});
test('통지서 앞면은 짧고, 근거는 별첨에 접혀 있다', () => {
  const n = decide(region, EVE), h = noticeHtml(n, W), [front, annex] = h.split('<details'), seen = front.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.ok(front.indexOf(n.it.name) < 700, '식당 이름이 맨 앞에 있다'); assert.ok(seen.length < 420, `앞면 글자 ${seen.length}`);
  assert.ok(front.includes('<dt>탈락</dt>') && front.includes('총무는 이 결정에 관여하지 않았습니다. 끝.')); assert.ok(annex.includes('심사 경과') && annex.includes('회식장소 선정 규정'));
  assert.ok(!/^ open/.test(annex), '별첨은 눌러야 펴진다');
});
test('통지서에 출처와 측정 주가 있고 태그가 새지 않는다', () => {
  const bad = structuredClone(region); bad.qs[0].list[0] = { id: 'x', name: '<img src=x onerror=1>', hits: 24, rank: 1, voters: 6 };
  const html = noticeHtml(decide(bad, { ...EVE, cap: 40000, cut: ['zzzzz'], used: ['far'], by: ['<b>나</b>'] }), W);
  assert.ok(!/<img|<b>나/.test(html)); assert.ok(html.includes('&lt;img')); assert.ok(html.includes('출처: <a href="https://www.genrank.com"')); assert.ok(html.includes('측정 12월 27일 주')); assert.ok(html.includes('모두 320,000원'));
  const fired = decide(bad, { ...EVE, cap: 40000, cut: ['zzzzz', 'yyyyy'], used: ['far', 'far', 'far'], by: ['', '', '<u>나</u>'] }); assert.ok(!/<img|<u>나/.test(letterHtml(fired)) && letterHtml(fired).includes('&lt;u&gt;나'));
});
test('예산은 그 시도의 외식비와 견준다', () => {
  const say = (sido, cap, kind) => fare(sido, cap, kind)?.says;
  assert.equal(fare('서울', 30000).basis, '서울 삼겹살 200g 평균 21,509원');
  assert.equal(say('서울', 30000), '1인분을 먹으면 8,491원 남습니다. 냉면은 둘이 한 그릇입니다.'); // 냉면 12,692원의 절반은 넘는다
  assert.equal(say('부산', 30000), '1인분을 먹으면 11,825원 남습니다. 냉면까지는 175원 모자랍니다. 총무가 내지는 않습니다.');
  assert.equal(say('인천', 30000), '1인분을 먹으면 12,144원 남습니다. 냉면까지 시켜도 61원 남습니다.');
  assert.equal(say('서울', 20000), '1인분에 1,509원 모자랍니다. 점심을 든든히 드시고 오십시오.');
  assert.equal(say('서울', 45000), '2인분을 먹으면 1,982원 남습니다. 냉면은 없습니다.');
  assert.equal(say('서울', 300000), '13인분 값입니다. 배가 먼저 부릅니다.');
  assert.equal(say('서울', 30000, 'chinese'), '한 사람에 세 그릇 값입니다. 탕수육 소스를 부을지는 규정에 없습니다.');
  assert.equal(say('서울', 90000, 'chinese'), '한 사람에 11그릇 값입니다. 탕수육 소스를 부을지는 규정에 없습니다.');
  assert.match(fare('세종', 30000).basis, /^충남\(세종 포함\)/);
  for (const x of [['서울', 30000, 'japanese'], ['서울', 0], ['', 30000]]) assert.equal(fare(...x), null, '표에 없으면 아무 말도 하지 않는다');
  const n = decide(region, { ...EVE, cap: 30000, only: 'korean' }), h = noticeHtml(n, W); assert.ok(h.includes('행정안전부 2026년 11월') && h.includes('8,491원')); assert.match(chatText(n, W, ''), /예산: 한 사람 30,000원까지 \(삼겹살 1인분, 냉면은 둘이 한 그릇입니다\)/);
  assert.ok(!noticeHtml(decide(region, EVE), W).includes('행정안전부'), '예산을 적지 않으면 견주지 않는다');
});
test('단톡방 글', () => {
  const t = chatText(decide(region, EVE), W, 'https://x/');
  assert.ok(t.includes('제가 고른 거 아닙니다.')); assert.ok(t.includes('2차(가실 분만): 견본커피')); assert.ok(t.includes('GenRank.com')); assert.ok(t.endsWith('https://x/'));
  assert.ok(chatText(decide(region, { ...EVE, when: '2027-01-06T19:00' }), W, '').includes('2차: 없음 (다음 날 출근)'));
  for (const step of [0, 1, 2]) assert.ok(chatText(decide(region, { ...EVE, cut: ['zzzzz', 'yyyyy'].slice(0, step) }), W, '').includes(PRICE[step]), '이의가 몇 번 남았는지 단톡방 글만 보고도 안다');
});
test('자료를 적은 곳마다 그 자료가 나온 GenRank.com 페이지가 걸려 있다', () => {
  const n = decide(region, EVE), h = noticeHtml(n, W), [front, annex] = h.split('<details'), web = 'https://www.genrank.com/ko-kr';
  assert.ok(front.includes(`GenRank.com에서 보기: <a href="${placeUrl(n.it.id)}"`) && front.includes(`${web}/q/${n.q.slug}`) && front.includes(`${web}/c/places-dining-${n.q.kind}/r/${region.slug}`), '정한 곳에는 식당, 질문, 그 동네의 음식 페이지를 모두 건다');
  for (const r of n.log) assert.ok(annex.includes(`href="${placeUrl(r.id)}" rel="noopener">${r.name}</a>`) && annex.includes(`${web}/q/${r.slug}`), r.name);
  for (const c of candidates(region).slice(0, 3)) assert.ok(howHtml(region).includes(`href="${placeUrl(c.id)}"`), c.name);
  assert.equal(placeUrl('중화객잔수-강남점-seoul-gangnam'), `${web}/e/${encodeURIComponent('중화객잔수-강남점-seoul-gangnam')}`);
});
test('세 번째 이의로는 장소가 아니라 총무가 바뀐다', () => {
  const first = decide(region, EVE), second = decide(region, { ...EVE, cut: [first.tag], used: ['far'], by: ['양 주임'] });
  const cut = [first.tag, second.tag], third = decide(region, { ...EVE, cut, used: ['far', 'full'], by: ['양 주임', ''] }), fired = decide(region, { ...EVE, cut, used: ['far', 'full', 'again'], by: ['양 주임', '', '말 대리'] });
  assert.equal(fired.it.name, third.it.name, '이번 장소는 그대로다'); assert.equal(boss(fired), '말 대리'); assert.equal(boss(decide(region, EVE)), '세 번째 신청인');
  assert.ok(noticeHtml(first, W).includes('<em>다음<br>총무</em>') && noticeHtml(second, W).includes('<b>양 주임</b>'), '이름이 이의 신청란에 차례로 적힌다');
  const text = letterText(fired, 'https://x/'), html = letterHtml(fired, { base: '/b/' });
  assert.ok(text.includes('다음 총무: 말 대리') && text.includes(`이번 장소: ${fired.it.name}.`) && text.endsWith('https://x/')); assert.ok(html.includes('총무 인수인계서') && html.includes('“저는 아무거나요”라는 답 7개') && html.includes('양 주임') && !html.includes('다음<br>총무'));
});
test('인수인계서는 다음 심사 차례와 첫 통지서를 넘긴다', () => {
  const first = decide(region, EVE), n = decide(region, { ...EVE, cut: [first.tag], used: ['far', 'far', 'far'] }), next = nextUp(n), gone = [n.tag, first.tag];
  assert.ok(next.length && next.every((it) => !gone.includes(tag(it.name))), '이번에 가는 곳과 이의가 나온 곳은 빠진다');
  const url = new URL(handUrl(n, '/b/'), 'https://x'); assert.equal(url.pathname, '/b/r/seoul-gangnam/'); assert.deepEqual(url.searchParams.get('x').split('.'), gone); assert.equal(url.searchParams.get('n'), '8');
  assert.equal(decide(region, { ...EVE, skip: gone }).it.name, next[0].name, '새 총무의 첫 통지서가 인수인계서에 적힌 차례대로 나온다');
});
test('자료가 빈 동네', () => { const n = decide({ ...region, qs: [] }, {}); assert.ok(n.empty); assert.ok(noticeHtml(n, W).includes('통지할 곳이 없습니다')); assert.equal(chatText(n, W, ''), ''); });
test('아래 설명은 고른 동네와 음식을 따라간다', () => {
  const r = structuredClone(region); r.name = '서면'; for (const q of r.qs) q.text = q.text.replace('강남', '서면');
  const all = howHtml(r), one = howHtml(r, 'korean');
  assert.ok(all.includes('서면의 질문')); assert.ok(!all.includes('강남')); assert.ok(one.includes('질문 1개를 씁니다'));
  assert.equal(howHtml({ ...region, qs: [] }), '');
});
