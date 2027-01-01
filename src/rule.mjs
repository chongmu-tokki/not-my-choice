// 회식장소 선정 규정. 사람이 읽는 조문과 그대로 계산하는 함수를 한 파일에 둔다.
// 조문을 고치면 결정도 같이 바뀐다.

const NOODLE = /국수|국시|밀면|냉면|면옥|막국수|우동|라멘|소바|생면|짬뽕|제면|면장|누들|수제비|칼제비|분식/;
const SOUP = /국밥|해장국|곰탕|설렁탕|순댓국|순대국|추어탕|미역국|어죽|만두/;
const BREAD = /빵|떡볶이|제과|베이커리|성심당/;

// 간판만 보고 아는 음식. 답변 글이 아니라 식당 이름으로 판단한다.
export function signboard(name) {
  if (/파스타|이태리|갈비|고기|삼겹|곱창|족발|보쌈/.test(name)) return ''; // 국수도 팔지만 상에 고기가 오른다
  if (NOODLE.test(name)) return '국수';
  if (SOUP.test(name)) return /만두/.test(name) ? '만두' : '국밥';
  return BREAD.test(name) ? '빵' : '';
}

const hour = (iso) => { const m = /T(\d\d):/.exec(iso || ''); return m ? +m[1] : 19; };
const lunch = (o) => hour(o.when) < 16;
const tight = (o) => o.cap > 0 && o.cap <= 30000;
const n = (it, k) => it.words?.[k] || 0;
const dated = (it) => (it.also || []).some((s) => s === 'date' || s === 'dining-best-date-dining');

// 제3조 각 호. law는 조문, off는 그 호를 쓰지 않는 때, hit은 걸리는 조건,
// say는 심사 경과에 적는 사실, aside는 처음 한 번만 붙이는 설명이다.
export const CAUSES = [
  { key: 'wait', short: '줄 서는 집', law: '답변에 ‘웨이팅’이 적힌 곳. 다만 네 명까지는 문제 삼지 아니한다.', off: (o) => o.people > 0 && o.people <= 4, hit: (it) => n(it, 'wait') > 0, say: (it) => `답변 ${n(it, 'wait')}개에 ‘웨이팅’`, aside: '다 같이 줄을 설 수는 없음' },
  { key: 'menu', short: '금방 먹는 집', law: '간판에 국수, 국밥, 만두, 빵이 적힌 곳. 건배할 틈이 없다. 다만 점심은 문제 삼지 아니한다.', off: lunch, hit: (it) => !!signboard(it.name), say: (it) => `간판이 ${signboard(it.name)}`, aside: '건배할 틈이 없음' },
  { key: 'date', short: '소개팅하는 집', law: '‘소개팅 맛집’ 질문에도 이름이 나온 곳. 팀장님과 마주 앉게 될 수 있다.', off: () => false, hit: dated, say: () => '‘소개팅 맛집’에도 나옴', aside: '팀장님과 마주 앉게 됨' },
  { key: 'shut', short: '일찍 닫는 집', law: '답변에 ‘재료 소진’이나 ‘점심 영업’이 적힌 곳. 다만 점심은 문제 삼지 아니한다.', off: lunch, hit: (it) => n(it, 'shut') > 0, say: (it) => `답변 ${n(it, 'shut')}개에 일찍 닫는다는 말`, aside: '저녁에 문이 닫혀 있을 수 있음' },
  { key: 'dear', short: '비싼 집', law: '한 사람 예산이 3만 원 이하인데 답변에 비싸다는 말이 적힌 곳.', off: (o) => !tight(o), hit: (it) => n(it, 'dear') > 0, say: (it) => `답변 ${n(it, 'dear')}개에 비싸다는 말`, aside: '예산을 넘길 수 있음' },
  { key: 'last', short: '지난번에 나온 집', law: '회식 대장이나 총무 인수인계서에 적힌 곳. 지난번에 갔거나 이의가 나온 곳이다.', off: (o) => !(o.skip || []).length, hit: (it, o) => o.skip.includes(tag(it.name)), say: () => '지난번 회식에 나온 곳', aside: '두 번 연속은 없음' }
];
export const plain = (s) => String(s).replace(/\s+/g, '');
// 주소에 식당 이름 대신 싣는 짧은 표시. 이름을 그대로 실으면 주소가 길어지고, 없는 이름도 적을 수 있게 된다.
export function tag(name) {
  let h = 0x811c9dc5;
  for (const c of plain(name)) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return h.toString(36).padStart(7, '0').slice(-5);
}
export const USUAL = { people: 8, cap: 30000 }; // 조건을 고르기 전의 회식. 보고서도 이 조건으로 심사한다
export const BIG = 7; // 이 수부터는 룸이나 단체석을 먼저 본다
export const NEAR = 5; // 다만 통과한 앞의 다섯 곳 안에서만 본다
export const roomy = (it) => n(it, 'room') + n(it, 'group') > 0;

// 한 곳을 심사한다. 걸린 사유를 모두 돌려준다. 비어 있으면 통과다.
export const check = (it, o = {}) => CAUSES.map((c, i) => ({ ...c, no: i + 1 })).filter((c) => !c.off(o) && c.hit(it, o)).map((c) => ({ key: c.key, no: c.no, short: c.short, text: c.say(it), aside: c.aside }));

// 많이 나온 차례로 줄 선 목록을 심사해 통과한 곳을 정할 차례대로 세운다.
// 일곱 명부터는 통과한 앞의 다섯 곳 가운데 ‘룸’이나 ‘단체’가 적힌 곳을 맨 앞으로 옮긴다.
export function examine(list, o = {}) {
  const rows = list.map((it, i) => ({ it, no: i + 1, fails: check(it, o) }));
  const pass = rows.filter((r) => !r.fails.length);
  if ((o.people || 0) < BIG) return { rows, order: pass };
  const near = pass.slice(0, NEAR);
  return { rows, order: [...near.filter((r) => roomy(r.it)), ...near.filter((r) => !roomy(r.it)), ...pass.slice(NEAR)] };
}

// 2027년 관공서 공휴일(대체공휴일 포함). 2차를 허가할지 정할 때만 쓴다.
export const HOLIDAYS = { '2026-12-25': '성탄절', '2027-01-01': '새해 첫날', '2027-02-06': '설 연휴', '2027-02-07': '설날', '2027-02-08': '설 연휴', '2027-02-09': '설 대체공휴일', '2027-03-01': '삼일절', '2027-05-01': '노동절', '2027-05-03': '노동절 대체공휴일', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-06-06': '현충일', '2027-07-17': '제헌절', '2027-07-19': '제헌절 대체공휴일', '2027-08-15': '광복절', '2027-08-16': '광복절 대체공휴일', '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴', '2027-10-03': '개천절', '2027-10-04': '개천절 대체공휴일', '2027-10-09': '한글날', '2027-10-11': '한글날 대체공휴일', '2027-12-25': '성탄절', '2027-12-27': '성탄절 대체공휴일' };

// 다음 날이 쉬는 날인가. { off, why }
export function nextDay(iso) {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || '');
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + 1));
  const day = '일월화수목금토'[d.getUTCDay()], key = d.toISOString().slice(0, 10);
  const label = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${day})`;
  if (HOLIDAYS[key]) return { off: true, label, why: HOLIDAYS[key] };
  return { off: day === '토' || day === '일', label, why: day === '토' || day === '일' ? '주말' : '출근하는 날' };
}

export const ARTICLES = [
  ['목적', ['이 규정은 회식 장소를 정한 책임이 총무에게 돌아가지 않게 하는 것을 목적으로 한다.']],
  ['순서', ['GenRank.com이 모은 AI 답변에 이름이 많이 나온 차례로 심사하여, 처음 통과한 곳으로 정한다.', '모두 탈락하면 이름이 가장 많이 나온 곳으로 정한다.']],
  ['탈락', ['다음 각 호의 어느 하나에 해당하는 곳은 회식 장소로 정하지 아니한다. 음식이 맛없다는 뜻이 아니다.'], CAUSES.map((c) => c.law)],
  ['우선', [`${BIG}명부터는 통과한 앞의 다섯 곳 가운데 답변에 ‘룸’이나 ‘단체’가 적힌 곳을 먼저 정한다.`]],
  ['2차', ['2차는 다음 날이 쉬는 날일 때만 허가한다. 가실 분만 간다.']],
  ['이의 신청', ['사유를 적어 두 번까지 할 수 있다. ‘그냥’은 사유가 아니다.', '세 번째로 이의를 신청한 사람은 다음 총무로 임명한다. 장소는 바꾸지 아니하고 총무를 바꾼다.']],
  ['총무', ['총무는 이 규정에 따른 결정에 관여하지 아니한다. 다만 계산은 총무가 한다.', '총무를 그만두는 사람은 인수인계서를 새 총무에게 넘긴다. 그날부터 “저는 아무거나요”라고 말할 수 있다.', '예산은 그 시도의 삼겹살 200g 평균 값과 견주어 적는다. 모자라는 돈을 총무가 내지는 아니한다.']]
];
