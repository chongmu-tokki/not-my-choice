// 동네 자료를 모두 모아 조사 보고서를 만든다. 문장 안의 숫자도 모두 여기서 센다.
import { check, CAUSES, plain, USUAL } from './rule.mjs';
import { decide, esc, KINDS, lastWeek, questionUrl, weekLabel } from './notice.mjs';

const pick = (r, kind) => r.qs.find((q) => q.kind === kind && q.list.length);
const has = (it, k) => (it.words?.[k] || 0) > 0;

export function survey(regions) {
  // 같은 동네에 “맛집 추천해 줘”와 “한식 맛집 추천해 줘”를 물었을 때, 많이 나온 다섯 곳 이야기에 적힌 낱말을 견준다
  const pairs = ['korean', 'chinese', 'japanese', 'western'].map((kind) => {
    const rows = regions.flatMap((region) => {
      const a = pick(region, 'any'), b = pick(region, kind);
      return a && b ? [{ region, a, b }] : [];
    });
    const places = ['a', 'b'].map((side) => rows.flatMap((x) => x[side].list));
    const count = (k) => places.map((list) => list.filter((it) => has(it, k)).length);
    return { kind, rows, n: rows.length, size: places.map((l) => l.length), count, same: rows.filter((x) => plain(x.a.list[0].name) === plain(x.b.list[0].name)).length };
  }).filter((p) => p.n >= 5);
  // ‘룸’이 가장 크게 벌어진 음식을 앞에 세운다
  const gap = (p) => { const [x, y] = p.count('room'); return y / p.size[1] - x / p.size[0]; };
  pairs.sort((x, y) => gap(y) - gap(x));
  const best = pairs[0];
  // 동네마다 “맛집” 1등을 규정에 비춘다
  const firsts = regions.flatMap((region) => {
    const q = pick(region, 'any');
    return q ? [{ region, q, it: q.list[0], fails: check(q.list[0], USUAL) }] : [];
  });
  const out = firsts.filter((f) => f.fails.length);
  const causes = CAUSES.map((c) => ({ key: c.key, short: c.short, n: firsts.filter((f) => f.fails.some((x) => x.key === c.key)).length })).filter((c) => c.n).sort((x, y) => y.n - x.n);
  // 한 주 사이에 통지서의 장소가 바뀐 동네
  const seen = regions.filter((r) => r.prev), moved = seen.flatMap((region) => {
    const a = decide(lastWeek(region), USUAL), b = decide(region, USUAL);
    return a.empty || b.empty || plain(a.it.name) === plain(b.it.name) ? [] : [{ region, from: a, to: b }];
  });
  return { pairs, best: best && gap(best) > 0 ? best : null, firsts, out, causes, seen: seen.length, moved };
}

// 식당마다 문 하나, 동네마다 한 묶음. 답변에 ‘룸’이 적힌 식당의 문만 열린다.
export function doorsHtml(p, side, base) {
  return `<div class="doors">${p.rows.map((x) => {
    const { list } = x[side], n = list.filter((it) => has(it, 'room')).length;
    return `<a class="five" href="${base}r/${x.region.slug}/" aria-label="${esc(`${x.region.name}, 식당 ${list.length}곳 가운데 ${n}곳에 룸이 적힘`)}">${list.map((it) => `<i class="door${has(it, 'room') ? ' open' : ''}"></i>`).join('')}</a>`;
  }).join('')}</div>`;
}
// 첫 화면에 붙이는 작은 그림. 한 줄에 동네 다섯 곳씩 세우면 불 켜진 창문처럼 보인다.
export function doorsSvg(p, side) {
  const shut = [], open = [], i = side === 'a' ? 0 : 1;
  p.rows.forEach((x, r) => x[side].list.forEach((it, d) => (has(it, 'room') ? open : shut).push(`M${(r % 5) * 64 + d * 12 + 1} ${Math.floor(r / 5) * 21 + 1}h8v15h-8z`)));
  return `<svg viewBox="0 0 315 ${Math.ceil(p.n / 5) * 21 - 3}" role="img" aria-label="식당 ${p.size[i]}곳 가운데 ${p.count('room')[i]}곳에 룸이 적힘"><path class="shut" d="${shut.join('')}"/><path class="lit" d="${open.join('')}"/></svg>`;
}

// 머리글 한 줄. 첫 화면과 보고서, 공유 글이 같은 문장을 쓴다.
export function headline(s) {
  if (!s.best) return `맛집 1등 ${s.firsts.length}곳 가운데 ${s.out.length}곳은 회식 심사에서 탈락합니다`;
  const [a, b] = s.best.count('room'), [m, n] = s.best.size;
  return `같은 동네 ${s.best.n}곳에서 AI에게 ‘맛집’을 물으니 룸이 적힌 식당은 ${m}곳 가운데 ${a}곳, 두 글자를 더 붙여 ‘${KINDS[s.best.kind]} 맛집’을 물으니 ${n}곳 가운데 ${b}곳이었습니다.`;
}

const link = (q, text) => `<a href="${questionUrl(q.slug)}" rel="noopener">${esc(text)}</a>`;
const LABEL = { room: '룸', group: '단체, 회식', book: '예약', park: '주차', drink: '술', wait: '웨이팅', dear: '비싸다', cheap: '가성비' };
const rooms = (q) => q.list.filter((it) => has(it, 'room')).map((it) => `<em>${esc(it.name)}</em>`).join(', ') || '룸이 적힌 곳 없음';

export function reportHtml(s, week, base) {
  const h = [];
  if (s.best) {
    const p = s.best, food = KINDS[p.kind], [a, b] = p.count('room'), [m, n] = p.size, [wa, wb] = p.count('wait');
    const ex = p.rows.find((x) => x.region.slug === 'seoul-gangnam') || p.rows[0];
    h.push(`<section class="find"><h2>1. ‘맛집’이라고 물으면 룸이 안 나옵니다</h2>
<p>같은 동네 ${p.n}곳에서 AI에게 “${esc(ex.a.text)}”와 “${esc(ex.b.text)}”를 물었습니다. 두 글자 차이입니다. 질문마다 가장 많이 나온 식당 다섯 곳씩을 문으로 세우고, 답변에 ‘룸’이 적힌 곳만 열었습니다.</p>
<div class="ask2"><figure><figcaption>“맛집” 답변의 식당 ${m}곳<b>룸 ${a}곳</b></figcaption>${doorsHtml(p, 'a', base)}</figure>
<figure><figcaption>“${food} 맛집” 답변의 식당 ${n}곳<b>룸 ${b}곳</b></figcaption>${doorsHtml(p, 'b', base)}</figure></div>
<p class="small">문 하나가 식당 하나, 다섯 개 한 묶음이 동네 하나입니다. 묶음을 누르면 그 동네의 통지서로 갑니다.</p>
<table><caption>다른 음식을 붙여도 같습니다</caption><thead><tr><th scope="col">붙인 말</th><th scope="col">견준 식당</th><th scope="col">“맛집”</th><th scope="col">붙여 물으면</th></tr></thead><tbody>${s.pairs.map((q) => { const r = q.count('room'), [x, y] = q.size; return `<tr><th scope="row">${KINDS[q.kind]}</th><td>${x === y ? `${x}곳씩` : `${x}곳, ${y}곳`}</td><td>룸 ${r[0]}곳</td><td><b>룸 ${r[1]}곳</b></td></tr>`; }).join('')}</tbody></table>
<p>${wa * 1.25 >= wb ? `‘맛집’ 답변이 말을 아낀 것은 아닙니다. ‘웨이팅’은 ${wa > wb ? '오히려 이쪽에 더 많이' : '양쪽에 비슷하게'} 적혔습니다(${wa}곳과 ${wb}곳). ` : ''}‘맛집’이라고 물으면 AI는 줄 서는 집을 떠올리고, 음식을 적어 물으면 자리 잡고 앉는 집을 떠올립니다. 회식 장소를 물을 때는 음식까지 적으십시오. 이곳의 통지서도 그래서 ‘맛집’ 답변만 보지 않고 한식, 중식, 일식, 양식 답변까지 함께 심사합니다.</p>
<table><thead><tr><th scope="col">식당 이야기에 적힌 말</th><th scope="col">“맛집” ${m}곳</th><th scope="col">“${food} 맛집” ${n}곳</th></tr></thead><tbody>${Object.keys(LABEL).map((k) => [k, p.count(k)]).filter(([, c]) => c[0] + c[1] > 0).map(([k, c]) => `<tr><th scope="row">${LABEL[k]}</th><td>${c[0]}곳</td><td>${c[1]}곳</td></tr>`).join('')}</tbody></table>
<details><summary>동네 ${p.n}곳의 답변 근거 모두 보기</summary><ul class="all">${p.rows.map((x) => `<li><span><b>${esc(x.region.name)}</b><br>${link(x.a, `“${x.a.text}”`)} ${rooms(x.a)}<br>${link(x.b, `“${x.b.text}”`)} ${rooms(x.b)}</span></li>`).join('')}</ul></details></section>`);
  }
  h.push(`<section class="find"><h2>${s.best ? '2. ' : ''}맛집 1등 ${s.firsts.length}곳 가운데 ${s.out.length}곳이 회식 심사에서 탈락했습니다</h2>
<p><a href="${base}rule/">회식장소 선정 규정</a> 제3조에 비추어 여덟 명이 한 사람 3만 원으로 저녁에 가는 회식을 심사했습니다. 맛이 없다는 뜻이 아닙니다. 너무 인기가 많거나, 너무 빨리 먹게 되거나, 분위기가 너무 좋은 곳입니다.</p>
<ul class="tally">${s.causes.map((c) => `<li><b>${c.n}</b>${c.short}</li>`).join('')}</ul>
<details><summary>동네 ${s.firsts.length}곳의 심사 결과 모두 보기</summary><ul class="all">${s.firsts.map((f) => `<li><b class="${f.fails.length ? 'no' : 'yes'}">${f.fails.length ? '탈락' : '통과'}</b><span><a href="${base}r/${f.region.slug}/">${esc(f.region.name)}</a> ${esc(f.it.name)}, ${link(f.q, `답변 ${f.q.asked}개 가운데 ${f.it.hits}개`)}${f.fails.length ? `<br>${esc(f.fails.map((x) => x.text).join(', '))}` : ''}</span></li>`).join('')}</ul></details></section>`);
  if (s.moved.length) h.push(`<section class="find"><h2>${s.best ? '3. ' : ''}한 주 사이에 회식 장소가 바뀐 동네 ${s.moved.length}곳</h2>
<p>지난주 자료와 이번 주 자료를 같은 규정으로 심사했습니다. ${s.seen}곳 가운데 ${s.moved.length}곳의 통지서가 바뀌었습니다. 총무는 아무것도 하지 않았습니다.</p>
<ul class="all">${s.moved.map((m) => `<li><span><a href="${base}r/${m.region.slug}/">${esc(m.region.name)}</a><br>${esc(m.from.it.name)} → <b>${esc(m.to.it.name)}</b>, ${link(m.to.q, `답변 ${m.to.q.asked}개 가운데 ${m.to.it.hits}개`)}</span></li>`).join('')}</ul></section>`);
  h.push(`<section class="find"><h2>세는 법</h2>
<p>식당은 최근 네 주 동안 이름이 나온 답변이 많은 차례로 질문마다 다섯 곳까지 봅니다. ‘룸’ 같은 낱말은 이번 주 답변만 봅니다. 답변에서 식당 이름이 나온 줄과 바로 다음 두 줄을 그 식당 이야기로 보고, 낱말이 적힌 답변이 하나라도 있으면 셉니다. ‘웨이팅 없이’처럼 뜻이 반대인 말은 뺍니다.</p>
<p><b>답변에 룸이 적혔다는 것이지, 룸이 있다는 것을 확인한 것은 아닙니다.</b> 거꾸로 답변에 없어도 룸이 있을 수 있습니다. 예약 전화에서 한 번 더 물어보십시오.</p>
<p>출처: <a href="https://www.genrank.com" rel="noopener">GenRank.com</a>, 측정 ${weekLabel(week)}. 낱말을 세고 견준 것은 이 페이지이며 GenRank.com의 발표가 아닙니다.</p></section>`);
  return h.join('\n');
}
