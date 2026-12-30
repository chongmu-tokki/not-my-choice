// 동네 자료를 모두 모아 조사 보고서를 만든다. 문장 안의 숫자도 모두 여기서 센다.
import { check, CAUSES, plain, USUAL } from './rule.mjs';
import { count, decide, esc, KINDS, lastWeek, questionUrl, services, vote, weekLabel } from './notice.mjs';

const pick = (r, kind) => r.qs.find((q) => q.kind === kind && q.list.length);
const has = (it, k) => (it.words?.[k] || 0) > 0;

// 위원회 기록: 동네마다, 주마다 AI들이 첫 번째로 댄 곳이 모두 같았던 적, 그리고 같은 AI가 한 주 뒤에 다른 곳을 댄 적.
// 이름이 남지 않은 것(null)끼리는 바뀌었는지 알 수 없으므로 바뀐 것으로 세지 않는다.
export function committee(history) {
  const c = { votes: 0, agree: 0, again: 0, changed: 0, weeks: 0, regions: 0 }, seen = new Set();
  for (const byWeek of Object.values(history?.regions || {})) {
    const weeks = Object.keys(byWeek).sort().filter((w) => Object.keys(byWeek[w]).length > 1); if (weeks.length) c.regions++;
    weeks.forEach((w, i) => {
      const now = byWeek[w], names = Object.values(now), before = byWeek[weeks[i - 1]] || {};
      c.votes++; seen.add(w); if (names[0] && names.every((x) => x === names[0])) c.agree++;
      for (const [who, name] of Object.entries(before)) if (who in now) { c.again++; if (name !== now[who]) c.changed++; }
    });
  }
  c.weeks = seen.size;
  return c.votes ? c : null;
}

export function survey(regions, history) {
  // 같은 동네에 “맛집 추천해 줘”와 “한식 맛집 추천해 줘”를 물었을 때, 1등 이야기에 적힌 낱말을 견준다
  const pairs = ['korean', 'chinese', 'japanese', 'western'].map((kind) => {
    const rows = regions.flatMap((region) => {
      const a = pick(region, 'any'), b = pick(region, kind);
      return a && b ? [{ region, qa: a, qb: b, a: a.list[0], b: b.list[0] }] : [];
    });
    const count = (k) => [rows.filter((x) => has(x.a, k)).length, rows.filter((x) => has(x.b, k)).length];
    return { kind, rows, n: rows.length, count, same: rows.filter((x) => plain(x.a.name) === plain(x.b.name)).length };
  }).filter((p) => p.n >= 5);
  // ‘룸’이 가장 크게 벌어진 음식을 앞에 세운다
  const gap = (p) => { const [x, y] = p.count('room'); return (y - x) / p.n; };
  const best = [...pairs].sort((x, y) => gap(y) - gap(x))[0];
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
  return { panel: committee(history), pairs, best: best && gap(best) > 0 ? best : null, firsts, out, causes, seen: seen.length, moved };
}

// 동네마다 문 하나. 1등 이야기에 ‘룸’이 적혀 있으면 열린다. base를 주면 누를 수 있는 문이 된다.
export function doorsHtml(p, side, base = '') {
  const doors = p.rows.map((x) => {
    const it = x[side], c = `door${has(it, 'room') ? ' open' : ''}`;
    return base ? `<a class="${c}" href="${base}r/${x.region.slug}/" aria-label="${esc(`${x.region.name} ${it.name}, ${has(it, 'room') ? '룸이 적힘' : '룸 이야기 없음'}`)}"></a>` : `<i class="${c}"></i>`;
  }).join('');
  return base ? `<div class="doors">${doors}</div>` : `<div class="doors" role="img" aria-label="${p.n}곳 가운데 ${p.count('room')[side === 'a' ? 0 : 1]}곳에 룸이 적힘">${doors}</div>`;
}

// 머리글. 첫 화면과 보고서, 공유 글이 같은 문장을 쓴다.
const panelists = (s) => services(s.firsts[0]?.q.services || 6);
export const subject = (s) => (s.panel ? (s.panel.agree ? `AI ${panelists(s)}의 의견이 같았던 것은 ${s.panel.votes}번 가운데 ${s.panel.agree}번입니다` : `AI ${panelists(s)}은 ${s.panel.votes}번 물어도 의견이 같지 않았습니다`) : '회식 장소를 물을 때는 ‘맛집’이라고 묻지 마십시오');
export const headline = (s) => (s.panel ? `AI ${panelists(s)}에 동네 ${s.panel.regions}곳의 맛집을 ${count(s.panel.weeks, '주')} 동안 물었습니다. 모두 같은 식당을 첫 번째로 댄 적은 ${s.panel.votes}번 가운데 ${s.panel.agree}번입니다.` : roomLine(s));
export const tallyHtml = (c) => `<ul class="tally ballots"><li><b>${c.votes}번</b>표결</li><li><b>${c.agree}번</b>만장일치</li><li><b>${c.changed}번</b>말을 바꿈</li></ul>`;
export function roomLine(s) {
  if (!s.best) return `맛집 1등 ${s.firsts.length}곳 가운데 ${s.out.length}곳은 회식 심사에서 탈락합니다`;
  const [a, b] = s.best.count('room');
  return `같은 동네 ${s.best.n}곳에 물었습니다. ‘맛집’ 1등 가운데 답변에 룸이 적힌 집은 ${a}곳, ‘${KINDS[s.best.kind]} 맛집’ 1등은 ${b}곳입니다.`;
}

const link = (q, text) => `<a href="${questionUrl(q.slug)}" rel="noopener">${esc(text)}</a>`;
const roomNote = (it) => (has(it, 'room') ? ` <em>룸 ${it.words.room}번</em>` : '');
const LABEL = { room: '룸', group: '단체, 회식', book: '예약', park: '주차', drink: '술', wait: '웨이팅', dear: '비싸다', cheap: '가성비' };

export function reportHtml(s, week, base) {
  const h = []; let no = 0; const c = s.panel;
  if (c) {
    const now = s.firsts.map((f) => ({ ...f, v: vote(f.q) })).filter((f) => f.v);
    h.push(`<section class="find"><h2>${++no}. 위원회는 ${c.agree ? '좀처럼 합의하지 못합니다' : '한 번도 합의하지 못했습니다'}</h2>
<p>회식장소결정위원회의 위원은 AI ${panelists(s)}입니다. 동네 ${c.regions}곳의 맛집을 ${count(c.weeks, '주')} 동안 매주 물었으니 표결이 ${c.votes}번 있었습니다. 위원이 모두 같은 식당을 첫 번째로 댄 적은 ${c.agree}번입니다.</p>
${tallyHtml(c)}
<p>말도 바꿉니다. 같은 위원에게 한 주 뒤에 같은 질문을 다시 했더니, ${c.again.toLocaleString('ko')}번 가운데 적어도 ${c.changed.toLocaleString('ko')}번은 첫 번째로 대는 곳이 달라졌습니다. 그래서 이 위원회는 표결로 정하지 않고 <a href="${base}rule/">규정</a>으로 정합니다.</p>
<p class="small">GenRank.com의 기록에는 동네마다 많이 나온 열 곳까지만 이름이 남습니다. 그 밖의 곳끼리 바뀐 것은 알 수 없어서 세지 않았고, 그래서 ‘적어도’입니다.</p>
${now.length ? `<details><summary>이번 주 동네 ${now.length}곳의 표결 모두 보기</summary><ul class="all">${now.map(({ region, q, v }) => `<li><span><a href="${base}r/${region.slug}/">${esc(region.name)}</a> ${link(q, `“${q.text}”`)}<br>${v.rows.map((r) => `${esc(r.name)} <em>${r.who.length}표</em>`).join(', ')}</span></li>`).join('')}</ul></details>` : ''}</section>`);
  }
  if (s.best) {
    const p = s.best, food = KINDS[p.kind], [a, b] = p.count('room');
    h.push(`<section class="find"><h2>${++no}. ‘맛집’이라고 물으면 룸이 안 나옵니다</h2>
<p>AI에게 “강남 맛집 추천해 줘”와 “강남 ${food} 맛집 추천해 줘”는 두 글자 차이입니다. 두 질문을 모두 물어본 동네 ${p.n}곳에서, 1등으로 가장 많이 나온 식당 이야기에 ‘룸’이 적혔는지 보았습니다.</p>
<div class="ask2"><figure><figcaption>“맛집 추천해 줘” 1등 ${p.n}곳<b>룸 ${a}곳</b></figcaption>${doorsHtml(p, 'a', base)}</figure>
<figure><figcaption>“${food} 맛집 추천해 줘” 1등 ${p.n}곳<b>룸 ${b}곳</b></figcaption>${doorsHtml(p, 'b', base)}</figure></div>
<p class="small">문 하나가 동네 하나입니다. 열린 문은 이번 주 답변에 ‘룸’이 적힌 곳입니다. 누르면 그 동네의 통지서로 갑니다.</p>
<p>두 질문의 1등이 같은 식당인 동네는 ${p.same}곳뿐입니다. 회식 장소를 물을 때는 음식까지 적어 물으십시오.</p>
<table><thead><tr><th scope="col">1등 이야기에 적힌 말</th><th scope="col">“맛집”</th><th scope="col">“${food} 맛집”</th></tr></thead><tbody>${Object.keys(LABEL).map((k) => [k, p.count(k)]).filter(([, c]) => c[0] + c[1] > 0).map(([k, c]) => `<tr><th scope="row">${LABEL[k]}</th><td>${c[0]}곳</td><td>${c[1]}곳</td></tr>`).join('')}</tbody></table>
<table><thead><tr><th scope="col">붙인 말</th><th scope="col">동네</th><th scope="col">룸</th><th scope="col">웨이팅</th></tr></thead><tbody>${s.pairs.map((q) => { const r = q.count('room'), w = q.count('wait'); return `<tr><th scope="row">${KINDS[q.kind]}</th><td>${q.n}곳</td><td>${r[0]} → ${r[1]}</td><td>${w[0]} → ${w[1]}</td></tr>`; }).join('')}</tbody></table>
<details><summary>동네 ${p.n}곳의 두 1등 모두 보기</summary><ul class="all">${p.rows.map((x) => `<li><span><b>${esc(x.region.name)}</b><br>${link(x.qa, `“${x.qa.text}”`)} ${esc(x.a.name)}${roomNote(x.a)}<br>${link(x.qb, `“${x.qb.text}”`)} ${esc(x.b.name)}${roomNote(x.b)}</span></li>`).join('')}</ul></details></section>`);
  }
  h.push(`<section class="find"><h2>${no ? `${++no}. ` : ''}맛집 1등 ${s.firsts.length}곳 가운데 ${s.out.length}곳이 회식 심사에서 탈락했습니다</h2>
<p><a href="${base}rule/">회식장소 선정 규정</a> 제3조에 비추어 여덟 명이 한 사람 3만 원으로 저녁에 가는 회식을 심사했습니다. 맛이 없다는 뜻이 아닙니다. 너무 인기가 많거나, 너무 빨리 먹게 되거나, 분위기가 너무 좋은 곳입니다.</p>
<ul class="tally">${s.causes.map((c) => `<li><b>${c.n}</b>${c.short}</li>`).join('')}</ul>
<details><summary>동네 ${s.firsts.length}곳의 심사 결과 모두 보기</summary><ul class="all">${s.firsts.map((f) => `<li><b class="${f.fails.length ? 'no' : 'yes'}">${f.fails.length ? '탈락' : '통과'}</b><span><a href="${base}r/${f.region.slug}/">${esc(f.region.name)}</a> ${esc(f.it.name)}, ${link(f.q, `답변 ${f.q.asked}개 가운데 ${f.it.hits}개`)}${f.fails.length ? `<br>${esc(f.fails.map((x) => x.text).join(', '))}` : ''}</span></li>`).join('')}</ul></details></section>`);
  if (s.moved.length) h.push(`<section class="find"><h2>${no ? `${++no}. ` : ''}한 주 사이에 회식 장소가 바뀐 동네 ${s.moved.length}곳</h2>
<p>지난주 자료와 이번 주 자료를 같은 규정으로 심사했습니다. ${s.seen}곳 가운데 ${s.moved.length}곳의 통지서가 바뀌었습니다. 총무는 아무것도 하지 않았습니다.</p>
<ul class="all">${s.moved.map((m) => `<li><span><a href="${base}r/${m.region.slug}/">${esc(m.region.name)}</a><br>${esc(m.from.it.name)} → <b>${esc(m.to.it.name)}</b>, ${link(m.to.q, `답변 ${m.to.q.asked}개 가운데 ${m.to.it.hits}개`)}</span></li>`).join('')}</ul></section>`);
  h.push(`<section class="find"><h2>세는 법</h2>
<p>1등은 최근 네 주 동안 가장 많은 답변에 이름이 나온 식당입니다. ‘룸’ 같은 낱말은 이번 주 답변만 봅니다. 답변에서 식당 이름이 나온 줄과 바로 다음 두 줄을 그 식당 이야기로 보고, 낱말이 적힌 답변이 하나라도 있으면 셉니다. ‘웨이팅 없이’처럼 뜻이 반대인 말은 뺍니다.</p>
<p><b>답변에 룸이 적혔다는 것이지, 룸이 있다는 것을 확인한 것은 아닙니다.</b> 거꾸로 답변에 없어도 룸이 있을 수 있습니다. 예약 전화에서 한 번 더 물어보십시오.</p>
<p>출처: <a href="https://www.genrank.com" rel="noopener">GenRank.com</a>, 측정 ${weekLabel(week)}. 낱말을 세고 견준 것은 이 페이지이며 GenRank.com의 발표가 아닙니다.</p></section>`);
  return h.join('\n');
}
