// 통지서의 내용을 정하고 글로 만든다. 서버(빌드)와 화면이 같은 함수를 쓴다.
import { BIG, examine, nextDay, plain, roomy, tag } from './rule.mjs';
import { FARE, fare } from './fare.mjs';
import { emptyHtml } from './trouble.mjs';

export const KINDS = { korean: '한식', chinese: '중식', japanese: '일식', western: '양식', any: '맛집' };

// 음식 고르기. 그 동네에 질문이 있는 음식만 보여 준다.
export const kindOptions = (region, now = '') => `<option value="">아무거나</option>${region.qs.filter((q) => q.kind !== 'any').map((q) => `<option value="${q.kind}"${q.kind === now ? ' selected' : ''}>${KINDS[q.kind]}</option>`).join('')}`;

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const won = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const DIGIT = { 0: 1, 1: 1, 2: 0, 3: 1, 4: 0, 5: 0, 6: 1, 7: 1, 8: 1, 9: 0 };
// 끝소리에 맞는 조사. 1은 받침이 있다, 2는 ㄹ 받침이다.
export function tail(word) {
  const w = String(word).replace(/\([^)]*\)\s*$/, '').replace(/[^0-9A-Za-z가-힣]+$/, '');
  const c = w.slice(-1);
  if (/[가-힣]/.test(c)) { const t = (c.charCodeAt(0) - 0xac00) % 28; return t === 0 ? 0 : t === 8 ? 2 : 1; }
  if (/\d/.test(c)) return c === '1' || c === '7' || c === '8' ? 2 : DIGIT[c];
  if (/[lL]/.test(c)) return 2;
  return /[mnbMNB]/.test(c) ? 1 : 0;
}
export const eun = (w) => w + (tail(w) ? '은' : '는');
export const ro = (w) => w + (tail(w) === 1 ? '으로' : '로');
export const iga = (w) => w + (tail(w) ? '이' : '가');
export const where = (r) => (!r.sido || r.sido === r.name ? r.name : `${r.sido} ${r.name}`);

// 다른 질문에도 나온 식당에 붙이는 특이 사항. 앞은 사실(그 질문), 뒤는 총무의 부탁이다.
export const ALSO = {
  date: ['소개팅 맛집', '팀장님과 둘이 마주 앉는 일이 없도록 자리를 배치하십시오.'],
  'dining-best-date-dining': ['소개팅이나 데이트하기 좋은 레스토랑', '팀장님과 둘이 마주 앉는 일이 없도록 자리를 배치하십시오.'],
  'dining-best-family-gathering': ['부모님 모시고 가기 좋은 식당', '사장님을 모셔도 됩니다.'],
  'dining-best-general-2': ['웨이팅해서라도 가볼 만한 맛집', '기다리는 시간은 회식에 넣지 마십시오.'],
  'dining-best-omakase': ['기념일에 가기 좋은 오마카세', '회비 잔액을 먼저 확인하십시오.'],
  'dining-best-buffet': ['특별한 날 가기 좋은 호텔 뷔페', '회비 잔액을 먼저 확인하십시오.'],
  'dining-best-general': ['파인다이닝 레스토랑', '건배사는 작은 목소리로 하십시오.'],
  'dining-best-company-dinner': ['회식하기 좋은 고깃집', '이의 신청이 받아들여지기 어렵습니다.'],
  'casual-restaurants-everyday-dining-ko': ['일상적으로 가기 좋은 가성비 맛집', '총무가 반깁니다.'],
  'korean-dining-foreign-guests': ['외국인 친구 데려가기 좋은 한식당', '해외 지사 손님이 오셔도 됩니다.']
};
export const WORD_LINES = {
  room: ['룸', '건배사가 밖으로 새지 않습니다.'],
  group: ['단체', '한 상에 모두 앉을 수 있는지 전화로 확인하십시오.'],
  book: ['예약', '오늘 전화하십시오.'],
  wait: ['웨이팅', '막내를 먼저 보내지 말고 예약하십시오.'],
  drink: ['술', '차는 회사에 두고 오십시오.'],
  park: ['주차', '차를 가져오신 분은 술을 드실 수 없습니다.'],
  cheap: ['가성비', '총무가 반깁니다.'],
  dear: ['비싸다는 말', '메뉴판을 먼저 보고 가십시오.']
};

export const REASONS = {
  again: { label: '지난번에 갔잖아', ok: true, why: '지난번에 다녀온 곳' },
  far: { label: '너무 멀어', ok: true, why: '너무 멂' },
  full: { label: '예약이 안 된대', ok: true, why: '예약이 꽉 참' },
  just: { label: '그냥 별로', ok: false, why: '기각합니다. ‘그냥’은 사유가 아닙니다.' },
  you: { label: '총무가 정해 줘', ok: false, why: '각하합니다. 총무에게는 결정할 권한이 없습니다.' }
};
export const MAX_APPEAL = 2; // 세 번째로 신청한 사람은 다음 총무가 된다

// 한 동네의 질문들에서 이름이 나온 답변의 비율이 높은 차례로 줄을 세운다. 음식을 고르면 그 질문만 본다.
export function candidates(region, only = '') {
  const out = [];
  for (const q of region.qs) {
    if (only && q.kind !== only) continue;
    for (const it of q.list) out.push({ ...it, q, share: q.asked ? it.hits / q.asked : 0 });
  }
  const seen = new Set();
  return out
    .sort((a, b) => b.share - a.share || a.rank - b.rank || b.voters - a.voters || a.name.localeCompare(b.name, 'ko'))
    .filter((it) => !seen.has(plain(it.name)) && seen.add(plain(it.name)));
}

export function dateLine(iso) {
  const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(iso || '');
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const day = '일월화수목금토'[d.getUTCDay()];
  let s = `${+m[2]}월 ${+m[3]}일(${day})`;
  if (m[4]) { const h = +m[4]; s += ` ${h < 12 ? '오전' : h < 18 ? '낮' : '저녁'} ${h % 12 || 12}시${m[5] !== '00' ? ' ' + +m[5] + '분' : ''}`; }
  return s;
}

const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
export const services = (n) => (COUNT[n] || n) + ' 곳';

// 지난주 자료(prev)를 지금 자료처럼 꺼낸다. 새 주가 끝나면 받아 온 자료 옆에 한 주 전 것을 같이 둔다.
export const lastWeek = (r) => (r.prev ? { ...r, ...r.prev, prev: null } : null);

// 통지서 한 장에 들어갈 것.
// opt.cut 이의 신청으로 취소된 곳, opt.skip 지난번에 간 곳, opt.pin 지난주 자료로 이미 통지한 곳 (모두 tag로 적는다)
export function decide(region, opt = {}) {
  const list = candidates(region, opt.only);
  if (!list.length) return { empty: true, region, opt };
  const cut = (opt.cut || []).slice(0, MAX_APPEAL), step = cut.length;
  const { rows, order } = examine(list, opt);
  const line = (order.length ? order : rows).filter((r) => !cut.includes(tag(r.it.name))); // 모두 탈락하면 가장 많이 나온 곳부터
  const kept = opt.pin && opt.week && opt.week !== region.week && rows.find((r) => tag(r.it.name) === opt.pin);
  const now = kept || line[0] || rows[rows.length - 1];
  const { it } = now, q = it.q;
  const back = (r) => cut.includes(tag(r.it.name));
  const told = new Set(); // 같은 설명은 한 번만 붙인다
  const verdict = (r) => r.fails.map((f) => { const once = !told.has(f.key); told.add(f.key); return once ? `${f.text}. ${f.aside}` : f.text; }).join('. ');
  const log = kept ? [] : rows.filter((r) => r !== now && (back(r) || r.no < now.no)).map((r) => ({
    name: r.it.name, hits: r.it.hits, asked: r.it.q.asked, slug: r.it.q.slug, kind: KINDS[r.it.q.kind],
    state: back(r) ? '취소' : r.fails.length ? '탈락' : '미룸', short: r.fails[0]?.short || '', last: r.fails.some((f) => f.key === 'last'),
    text: back(r) ? '이의 신청을 받아들임' : r.fails.length ? verdict(r) : '답변에 ‘룸’이나 ‘단체’가 적힌 곳을 먼저 정함'
  }));
  // 같은 조건으로 지난주 자료를 심사했을 때와 장소가 다르면 적는다
  const old = !step && !kept && lastWeek(region), was = old && decide(old, { ...opt, used: [], by: [], pin: '', week: '' });
  const moved = was && !was.empty && plain(was.it.name) !== plain(it.name) ? { name: was.it.name, week: old.week } : null;
  const notes = moved ? [`${weekLabel(moved.week)} 자료로는 ${moved.name}${tail(moved.name) ? '이었' : '였'}습니다. 한 주 사이에 AI의 답이 바뀌었습니다.`] : [];
  const asked = new Set(); // 같은 부탁은 한 번만 한다
  for (const s of it.also || []) if (ALSO[s] && !asked.has(ALSO[s][1])) { asked.add(ALSO[s][1]); notes.push(`이곳은 ‘${s === 'date' ? region.name + ' ' : ''}${ALSO[s][0]}’ 답변에도 나옵니다. ${ALSO[s][1]}`); }
  for (const [k, [word, ask]] of Object.entries(WORD_LINES)) if (it.words?.[k]) notes.push(`이번 주 답변 ${it.words[k]}개가 이곳 이야기에 ‘${word}’${tail(word) ? '을' : '를'} 적었습니다. ${ask}`);
  if (it.hits * 2 <= q.asked) notes.push('과반은 아닙니다. 그래도 규정대로 정한 곳입니다.');
  const cafe = region.cafe?.list?.[0];
  return {
    cafe: cafe && { name: cafe.name, hits: cafe.hits, asked: region.cafe.asked, slug: region.cafe.slug, text: region.cafe.text },
    region, opt, step, it, q, log, tag: tag(it.name), kept: !!kept, left: line.length - 1,
    kind: KINDS[q.kind] || '식당', notes: notes.slice(0, 3),
    why: `AI ${services(q.services)}에 네 주 동안 물은 답변 ${q.asked}개 가운데 ${it.hits}개에 이름이 나왔습니다.`,
    order: kept ? `${weekLabel(opt.week)} 자료로 정해 이미 통지한 곳입니다. 새 자료가 나왔지만 장소는 바꾸지 않습니다.` : !order.length ? '심사에서 모두 탈락하여 가장 많이 나온 곳으로 정했습니다.' : step ? `이의 신청을 받아들여 ${step === 1 ? '그다음' : '그 다음다음'} 차례로 다시 정했습니다.` : now.no === 1 ? '가장 많이 나온 이름이고, 심사에도 걸리지 않았습니다.' : (opt.people || 0) >= BIG && roomy(it) ? '통과한 곳 가운데 답변에 ‘룸’이나 ‘단체’가 적힌 첫 번째 곳입니다.' : '많이 나온 차례로 심사해서 처음 통과한 곳입니다.',
    when: dateLine(opt.when), next: nextDay(opt.when), people: opt.people || 0, cap: opt.cap || 0, fare: fare(region.sido, opt.cap, q.kind), none: !order.length, moved
  };
}

export const weekLabel = (w) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(w || ''); return m ? `${+m[2]}월 ${+m[3]}일 주` : ''; };
export const questionUrl = (slug) => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(slug)}`;

const names = (by = []) => by.map((b) => b || '이름 없음');
// 이의 신청 기록. 사유와 신청인은 주소에 실려 다닌다.
export const appeals = (opt = {}) => (opt.used || []).slice(0, MAX_APPEAL).map((k, i) => ({ who: names(opt.by)[i] || '이름 없음', why: REASONS[k]?.why || '' }));

export function chatText(n, week, url) {
  if (n.empty) return '';
  const L = [`[회식 장소 ${n.step ? '재결정' : '결정'} 통지]`];
  if (n.when) L.push(`일시: ${n.when}`);
  L.push(`장소: ${n.it.name} (${where(n.region)}, ${n.kind})`);
  if (n.people) L.push(`인원: ${n.people}명`);
  if (n.cap) L.push(`예산: 한 사람 ${won(n.cap)}원까지${n.fare ? ` (${n.fare.short})` : ''}`);
  if (n.next && !n.next.off) L.push('2차: 없음 (다음 날 출근)');
  else if (n.cafe) L.push(`2차(가실 분만): ${n.cafe.name}`);
  for (const a of appeals(n.opt).slice(0, n.step)) L.push(`이의 신청: ${a.who} (${a.why})`);
  L.push(`이유: AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나왔습니다 (GenRank.com, ${weekLabel(week)})`);
  L.push('제가 고른 거 아닙니다.');
  if (url) L.push(`통지서 보기, 이의 신청: ${url}`);
  return L.join('\n');
}

const ask = (q, text = q.text) => `<a href="${questionUrl(q.slug)}" rel="noopener">${esc(text)}</a>`;
const SHOW = 4; // 심사 경과에 이름을 적는 수. 나머지는 수만 적는다

function logHtml(n) {
  if (!n.log.length) return '';
  const must = (r) => r.state === '취소' || r.last, few = n.log.filter((r) => !must(r)).slice(0, Math.max(1, SHOW - n.log.filter(must).length));
  const show = n.log.filter((r) => must(r) || few.includes(r)), more = n.log.filter((r) => !show.includes(r));
  const count = ['탈락', '미룸'].map((s) => [s, more.filter((r) => r.state === s).length]).filter(([, c]) => c).map(([s, c]) => `${s} ${c}곳`).join(', ');
  return `<li>심사 경과(GenRank.com 답변에 많이 나온 차례)<ul class="log">${show.map((r) => `<li><b class="${r.state === '탈락' ? 'no' : 'hold'}">${r.state}</b><span><em>${esc(r.name)}</em> ${r.kind}, ${ask(r, `답변 ${r.asked}개 가운데 ${r.hits}개`)}<br>${esc(r.text)}</span></li>`).join('')}${count ? `<li class="more">그 밖에 ${count}</li>` : ''}</ul></li>`;
}

// 통지서 앞면에는 결정과 까닭만 적는다. 탈락한 곳은 이름과 사유를 한 줄로 줄이고, 답변 수와 원문 링크는 별첨에 적는다.
const FRONT = 3;
function outRow(n) {
  const out = n.log.filter((r) => r.state === '탈락'), more = out.length - FRONT;
  return out.length ? `<div class="row"><dt>탈락</dt><dd>${out.slice(0, FRONT).map((r) => `${esc(r.name)}<i>(${r.short})</i>`).join(', ')}${more > 0 ? ` 외 ${more}곳` : ''}</dd></div>` : '';
}
export const SEAL = '<i class="seal" aria-hidden="true"><b>제가</b><b>고른거</b><b>아닙니다</b></i>';

export function noticeHtml(n, week, { team = '우리 팀', no = '', base = '/' } = {}) {
  if (n.empty) return emptyHtml(esc(n.region.name));
  const rows = [`<div class="row place"><dt>장소</dt><dd><strong>${esc(n.it.name)}</strong><span>${esc(where(n.region))} · ${n.kind} · ${ask(n.q, `AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개`)}에 나온 곳</span></dd></div>`];
  if (n.when) rows.push(`<div class="row"><dt>일시</dt><dd>${n.when}</dd></div>`);
  if (n.people) rows.push(`<div class="row"><dt>인원</dt><dd>${n.people}명</dd></div>`);
  if (n.cap) rows.push(`<div class="row"><dt>예산</dt><dd>한 사람 ${won(n.cap)}원까지${n.fare ? `<span class="fare">${n.fare.short}</span>` : ''}</dd></div>`);
  rows.push(outRow(n));
  if (n.step) rows.push(`<div class="row"><dt>이의</dt><dd>${appeals(n.opt).slice(0, n.step).map((a) => `${esc(a.who)}: ${esc(a.why)}. 받아들임.`).join('<br>') || '받아들임.'}</dd></div>`);
  if (n.next) rows.push(`<div class="row"><dt>2차</dt><dd>${n.next.off ? `허가. 다음 날 ${n.next.label}은 쉬는 날(${n.next.why})` : `불허. 다음 날 ${n.next.label}은 출근하는 날`}</dd></div>`);
  // 별첨
  const li = [`<li>관련: <a href="${base}rule/">회식장소 선정 규정</a>, GenRank.com의 질문 ${ask(n.q, `“${n.q.text}”`)}</li>`, `<li>정한 이유: ${n.order}</li>`, logHtml(n)];
  if (n.fare) li.push(`<li>예산: ${n.fare.basis}(<a href="${FARE.url}" rel="noopener">${FARE.from} ${FARE.month}</a>). ${n.fare.says}${n.people ? ` ${n.people}명이면 모두 ${won(n.cap * n.people)}원까지입니다.` : ''}</li>`);
  if (n.notes.length) li.push(`<li>알아 둘 것<ul>${n.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></li>`);
  const cafe = n.cafe && `<b>${esc(n.cafe.name)}</b>`, src = n.cafe && ` (${ask(n.cafe, `“${n.cafe.text}” 답변 ${n.cafe.asked}개 가운데 ${n.cafe.hits}개`)})`;
  if (n.next && !n.next.off) li.push(`<li>2차는 허가하지 않습니다.${n.cafe ? ` 커피 한 잔까지는 봐 드립니다: ${cafe}${src}` : ''}</li>`);
  else if (n.cafe) li.push(`<li>2차를 허가합니다. 가실 분만 ${cafe}${ro(n.cafe.name).slice(n.cafe.name.length)} 가십시오${src}. 총무는 1차까지만 갑니다.</li>`);
  return `<article class="paper" aria-label="회식 장소 결정 통지서">
<header><p class="org">${esc(team)} 회식장소결정위원회</p>
<dl class="to"><div><dt>수신</dt><dd>${esc(team)} 전원</dd></div><div><dt>제목</dt><dd>회식 장소 ${n.step ? `재결정(${n.step + 1}차)` : '결정'} 통지</dd></div></dl></header>
<dl class="rows">${rows.join('')}</dl>
<p class="not-me">총무는 이 결정에 관여하지 않았습니다. 끝.</p>
<p class="sign"><span>회식장소결정위원회${SEAL}</span></p>
<details class="annex"><summary>별첨: 심사 경과와 근거</summary><ol class="body">${li.join('')}</ol></details>
<footer><dl><div><dt>기안</dt><dd>AI ${services(n.q.services)}</dd></div><div><dt>결재</dt><dd>규정</dd></div><div><dt>협조</dt><dd>총무(마지못해)</dd></div></dl>
<p>시행 회식-${esc(no || week)} · 측정 ${weekLabel(week)} · 출처: <a href="https://www.genrank.com" rel="noopener">GenRank.com</a></p></footer></article>`;
}

// 세 번째로 이의를 신청한 사람에게 가는 임명장
export const letterText = (who, url) => `[임명장]\n성명: ${who || '세 번째 신청인'}\n위 사람은 회식 장소에 세 번째로 이의를 신청하였으므로 규정 제6조에 따라 다음 회식 총무로 임명합니다.\n장소는 직접 고르시기 바랍니다.${url ? `\n${url}` : ''}`;
export function letterHtml(who, region, { base = '/' } = {}) {
  return `<article class="paper letter" aria-label="총무 임명장"><p class="org big">임 명 장</p>
<dl class="to"><div><dt>성명</dt><dd>${esc(who || '세 번째 신청인')}</dd></div><div><dt>직책</dt><dd>다음 회식 총무</dd></div></dl>
<p>위 사람은 ${esc(region.name)} 회식 장소에 세 번째로 이의를 신청하였으므로 <a href="${base}rule/">회식장소 선정 규정</a> 제6조에 따라 다음 회식 총무로 임명합니다.</p>
<p>다음 장소는 직접 고르시기 바랍니다. 거절은 이의 신청으로 보지 않습니다. 고르기 어려우면 <a href="${base}">통지서에 맡기십시오</a>.</p>
<p class="sign"><span>회식장소결정위원회${SEAL}</span></p></article>`;
}

// 같은 동네의 음식별 통지서로 가는 링크. 음식마다 주소가 따로 있다.
export function alsoHtml(region, kind = '', base = '/') {
  const to = [['any', '전체'], ...region.qs.filter((q) => q.kind !== 'any' && q.list.length).map((q) => [q.kind, KINDS[q.kind]])].filter(([k]) => k !== (kind || 'any'));
  return to.length ? `${esc(region.name)}의 다른 통지서: ${to.map(([k, t]) => `<a href="${base}r/${region.slug}/${k === 'any' ? '' : k + '/'}">${t}</a>`).join(' ')}` : '';
}

// 통지서 아래에 붙는 설명. 동네나 음식을 바꾸면 화면에서도 다시 쓴다.
export function howHtml(region, kind = '', base = '/') {
  const top3 = candidates(region, kind).slice(0, 3);
  if (!top3.length) return '';
  const used = kind ? region.qs.filter((q) => q.kind === kind) : region.qs;
  const qs = used.map((q) => ask(q, `“${q.text}”`)).join(', ');
  const top = top3.map((c) => `${esc(c.name)}(${KINDS[c.q.kind]}) ${c.hits}번`).join(', ');
  return `<p>GenRank.com은 매주 AI ${services(used[0].services)}에 같은 질문을 하고 답변에 나온 이름을 적어 둡니다. 네 주를 합치면 질문 하나에 답변이 ${used[0].asked}개입니다. 여기서는 ${esc(region.name)}의 질문 ${used.length}개를 씁니다: ${qs}.</p>
<p>${weekLabel(region.week)}까지 네 주 동안의 답변에서 이름이 가장 많이 나온 곳은 ${top}입니다. 이 차례대로 <a href="${base}rule/">회식장소 선정 규정</a>에 비추어 보고, 처음 통과한 곳으로 정합니다. ‘탈락’은 여럿이 회식하기에 맞지 않는다는 뜻이고 맛이나 가격을 잰 것이 아닙니다. GenRank.com이 매기는 점수 순위와도 다를 수 있습니다. 여기서는 이름이 나온 답변의 수와, 답변에 적힌 낱말만 셉니다.</p>
<p>출처: <a href="https://www.genrank.com" rel="noopener">GenRank.com</a>, 측정 ${weekLabel(region.week)}. 새 주의 측정이 끝나면 이 페이지도 새로 만들어집니다.</p>`;
}
