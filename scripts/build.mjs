// data/ 를 읽어 dist/ 에 페이지를 만든다. 동네마다, 동네의 음식마다 주소가 하나씩 생긴다.
import { mkdir, readFile, readdir, rm, writeFile, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { head, META } from '../src/head.mjs';
import { feed, feedHtml } from '../src/calendar.mjs';
import { alsoHtml, decide, esc, howHtml, kindOptions, KINDS, kindUrl, lastWeek, noticeHtml, PRICE, REASONS, SEAL, weekLabel } from '../src/notice.mjs';
import { phoneHtml } from '../src/phone.mjs';
import { SIDO } from '../src/region.mjs';
import { doorsSvg, headline, reportHtml, survey } from '../src/report.mjs';
import { ARTICLES, USUAL } from '../src/rule.mjs';

const SITE = (process.env.SITE_URL || 'http://localhost:8080').replace(/\/$/, '');
const BASE = new URL(SITE + '/').pathname;
const OUT = process.env.OUT_DIR || 'dist';
const DATA = process.env.DATA_DIR || 'data';
const read = async (p) => JSON.parse(await readFile(p, 'utf8'));

const meta = await read(`${DATA}/meta.json`);
const files = (await readdir(`${DATA}/regions`)).filter((f) => f.endsWith('.json')).sort();
const regions = [];
for (const f of files) regions.push(await read(`${DATA}/regions/${f}`));
if (!regions.length) throw new Error(`${DATA}/ 에 자료가 없다. 먼저 npm run fetch (열쇠 필요) 또는 npm run sample 을 돌린다.`);
// 시도 차례로, 그 안에서는 시 전체를 맨 앞에 두고 가나다로 늘어놓는다
const order = new Map(Object.values(SIDO).map((s, i) => [s, i]));
const whole = (r) => (r.name === r.sido ? 0 : 1);
regions.sort((a, b) => (order.get(a.sido) ?? 99) - (order.get(b.sido) ?? 99) || whole(a) - whole(b) || a.name.localeCompare(b.name, 'ko'));

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/data`, { recursive: true });
// 파일 주소에 내용 표시(v)를 붙여, 다시 온 사람이 예전 화면 코드를 섞어 쓰지 않게 한다
const code = await Promise.all(['style.css', 'rule.mjs', 'fare.mjs', 'trouble.mjs', 'notice.mjs', 'voice.mjs', 'broadcast.mjs', 'phone.mjs', 'calendar.mjs', 'ledger.mjs', 'paint.mjs', 'app.mjs'].map(async (f) => [f, await readFile(`src/${f}`, 'utf8')]));
const V = createHash('sha256').update(code.map(([, c]) => c).join('')).digest('hex').slice(0, 8);
for (const [f, c] of code) await writeFile(`${OUT}/${f}`, c.replace(/from '(\.\/[a-z]+\.mjs)'/g, `from '$1?v=${V}'`));
if (existsSync('assets')) await cp('assets', `${OUT}/assets`, { recursive: true });

const pages = [];
const bySido = new Map();
for (const r of regions) bySido.set(r.sido, [...(bySido.get(r.sido) || []), r]);
const ready = new Set(regions.filter((r) => !decide(r, {}).empty).map((r) => r.slug)); // 이름이 하나도 없는 동네는 페이지가 없다
const other = (r) => (r.area && !r.area.replaceAll(' ', '').includes(r.name) ? `<i>${esc(r.area)}</i>` : ''); // 둔산(서구)처럼 행정 구역 이름이 다르면 같이 적는다
const links = (rs) => rs.filter((r) => ready.has(r.slug)).map((r) => `<a href="${BASE}r/${r.slug}/">${esc(r.name)}${other(r)}</a>`).join(' ');
const options = (now) => {
  return [...bySido].map(([s, rs]) => `<optgroup label="${esc(s)}">${rs.map((r) => `<option value="${r.slug}"${r.slug === now ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</optgroup>`).join('');
};

const found = survey(regions.filter((r) => ready.has(r.slug)));
const top = (m, week, q) => head(m, { site: SITE, base: BASE, v: V, week, q });
const foot = `<p class="src">자료 출처: <a href="https://www.genrank.com" rel="noopener">GenRank.com</a> · 만든 곳: <a href="https://www.instagram.com/chongmu_tokki/" rel="noopener">총무토끼</a> · <a href="https://github.com/chongmu-tokki/not-my-choice" rel="noopener">코드</a></p>`;
// 첫 화면에 붙는 조사 결과 한 장. 식당마다 문 하나이고, 답변에 ‘룸’이 적힌 곳만 열려 있다
const teaser = `<aside class="teaser"><h2>이번 주 조사 결과</h2><p>${esc(headline(found))}</p>${found.best ? `<div class="mini"><figure>${doorsSvg(found.best, 'a')}<figcaption>“맛집” <b>룸 ${found.best.count('room')[0]}곳</b> <a href="${kindUrl('any')}" rel="noopener">GenRank.com에서 보기</a></figcaption></figure><figure>${doorsSvg(found.best, 'b')}<figcaption>“${KINDS[found.best.kind]} 맛집” <b>룸 ${found.best.count('room')[1]}곳</b> <a href="${kindUrl(found.best.kind)}" rel="noopener">GenRank.com에서 보기</a></figcaption></figure></div>` : ''}${found.moved.length ? `<p>한 주 사이에 회식 장소가 바뀐 동네는 ${found.seen}곳 가운데 ${found.moved.length}곳입니다.</p>` : ''}<p><a href="${BASE}report/">조사 보고서 보기</a></p></aside>`;
const HANDSET = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.5 0 1 .4 1 1V20c0 .6-.5 1-1 1A17 17 0 0 1 3 4c0-.6.5-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.4 0 .8-.2 1z"/></svg>';
const SPEAKER = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l6 5V4L7 9H3zm13.2-1.6 1.3-1.5a8 8 0 0 1 0 12.2l-1.3-1.5a6 6 0 0 0 0-9.2zm-2 2.4a3 3 0 0 1 0 4.4z"/></svg>';

function page(m, n, kind = '') {
  const { region } = n, { path } = m;
  const near = links(bySido.get(region.sido).filter((r) => r.slug !== region.slug));
  pages.push({ path, region, kind, n });
  return `${top(m, region.week, n.q)}
<body><main class="board"><div class="two"><div class="left"><p class="memo">회식 장소, 알아서 잡아 봐~ (팀장)</p>
<div class="top"><h1>제가 고른 거<br>아닙니다</h1><img class="rabbit" src="${BASE}assets/rabbit.webp" alt="정색한 총무 토끼" width="300" height="496"></div>
<p class="lead">회식 장소 불만은 두 번까지 무료입니다.<br><b>세 번째로 말하는 분이 다음 총무입니다.</b><br>동네만 고르면 통지서가 나옵니다.</p>
<form class="ask" id="ask" onsubmit="return false"><select id="r" aria-label="동네">${options(region.slug)}</select>에서 <input id="n" type="number" inputmode="numeric" min="2" max="99" value="8" aria-label="사람 수">명이 <select id="k" aria-label="음식">${kindOptions(region, kind)}</select> 먹습니다.<br><input id="d" type="datetime-local" aria-label="날짜와 시각">, <span class="nb">한 사람 <input id="cap" type="text" inputmode="numeric" autocomplete="off" value="30,000" aria-label="한 사람 예산">원까지.</span></form>
<p class="fresh" id="fresh" role="status"></p></div>
<div class="right"><div id="doc">${noticeHtml(n, region.week, { base: BASE })}</div>
<div class="do first" id="first"><p class="now" id="now" aria-live="polite">${n.empty ? '' : `결정: ${esc(n.it.name)}`}</p><button id="ring" class="air" type="button">${HANDSET}전화로 통보받기</button><button id="send" type="button">단톡방에 보내기</button></div>
<div class="do"><button id="air" class="plain" type="button">${SPEAKER}사내 방송</button><button id="copy" class="plain" type="button">글 복사</button><button id="save" class="plain" type="button">그림 저장</button><button id="cal" class="plain" type="button">일정</button><a id="map" class="plain" href="${mapUrl(n)}" target="_blank" rel="noopener">지도</a></div>
<p class="also" id="also">${alsoHtml(region, kind, BASE)}</p>
<p class="also" id="weekly">${feedHtml(region, SITE)}</p>
<section class="slip" id="slip" data-step="0"><div class="blank" aria-hidden="true"><b>임 명 장</b><span>성명 <i></i></span><span>직책 다음 회식 총무</span></div><div class="form"><h2>이의 신청서</h2><p id="price">${PRICE[0]}</p><label class="who">신청인 <input id="who" type="text" maxlength="10" autocomplete="off" placeholder="예: 양 주임"></label><div class="why">${Object.entries(REASONS).map(([k, v]) => `<button type="button" data-why="${k}">${v.label}</button>`).join('')}</div><output id="out" aria-live="polite"></output><button type="button" class="undo" id="undo" hidden>처음 통지서로 돌아가기</button></div></section>
<section class="ledger" id="book" hidden><h2>회식 대장</h2><p>이 기기에만 적어 둡니다. 지난번에 간 곳은 다음 심사에서 뺍니다.</p><ul id="rows"></ul></section></div></div>
${teaser}
<section class="how"><h2>어떻게 정했나</h2><div id="how">${howHtml(region, kind, BASE)}</div><p>먹고 나서 나눌 때는 <a href="https://claude.ai/artifact/ArnASVpQzaNGDXWjbkE2de#dinner" rel="noopener">총무토끼 회식비 정산기</a>가 한 사람 금액을 계산합니다.</p></section>
${path === '/' ? `<nav class="near"><h2>통지서가 나온 동네 ${ready.size}곳</h2><dl>${[...bySido].map(([s, rs]) => [s, links(rs)]).filter(([, l]) => l).map(([s, l]) => `<div><dt>${esc(s)}</dt><dd>${l}</dd></div>`).join('')}</dl></nav>` : `<nav class="near"><h2>다른 동네의 통지서</h2><dl>${near ? `<div><dt>${esc(region.sido)}</dt><dd>${near}</dd></div>` : ''}<div><dt>전국</dt><dd><a href="${BASE}">처음으로</a></dd></div></dl></nav>`}
${foot}</main><dialog id="tv" class="tv" aria-label="사내 방송"><div class="horn" aria-hidden="true"><i></i></div><p class="lamp">사내 방송</p><p id="line" aria-live="assertive"></p><p id="sub"></p><p class="mark" aria-hidden="true"><b>제가</b><b>고른거</b><b>아닙니다</b></p><img src="${BASE}assets/rabbit.webp" alt="" width="300" height="496"><div class="ctl"><button type="button" id="replay" hidden>다시 방송</button><button type="button" id="stop">방송 멈추기</button></div></dialog>
${phoneHtml(SEAL)}
<div class="note" id="note" role="status"></div>
<script type="application/json" id="state">${JSON.stringify({ base: BASE, site: SITE, kind, week: meta.week, region }).replace(/</g, '\\u003c')}</script><script type="module" src="${BASE}app.mjs?v=${V}"></script></body></html>`;
}

// 조사 보고서와 규정은 통지서와 같은 종이에 쓴다
function sheet(m, org, subject, body) {
  const { path } = m;
  pages.push({ path, region: { week: meta.week } });
  return `${top(m, meta.week)}
<body><main class="board one"><p class="back"><a href="${BASE}">제가 고른 거 아닙니다</a></p><article class="paper report"><header><p class="org">${org}</p><h1>${esc(subject)}</h1></header>
${body}
<p class="sign"><span>회식장소결정위원회<i class="seal" aria-hidden="true"><b>제가</b><b>고른거</b><b>아닙니다</b></i></span></p></article>
<div class="do"><a href="${BASE}">우리 동네 통지서 받기</a><a class="plain" href="${BASE}${path === '/rule/' ? 'report/' : 'rule/'}">${path === '/rule/' ? '조사 보고서 보기' : '규정 보기'}</a></div>${foot}</main></body></html>`;
}
const rulesHtml = () => `<ol class="law">${ARTICLES.map(([name, lines, items], i) => `<li><h2>제${i + 1}조(${name})</h2>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}${items ? `<ol>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}</li>`).join('')}</ol>
<p class="add"><b>부칙</b> 이 규정은 ${weekLabel(meta.week)}의 측정부터 시행한다. 이 규정으로 심사하니 동네 맛집 1등 ${found.firsts.length}곳 가운데 ${found.out.length}곳이 탈락하였다(<a href="${BASE}report/">조사 보고서</a>).</p>`;
const mapUrl = (n) => (n.empty ? '#' : `https://map.naver.com/p/search/${encodeURIComponent(`${n.region.name} ${n.it.name}`)}`);

const write = async (m, html) => { await mkdir(OUT + m.path, { recursive: true }); await writeFile(`${OUT}${m.path}index.html`, html); };
for (const r of regions) {
  await writeFile(`${OUT}/data/${r.slug}.json`, JSON.stringify(r));
  const n = decide(r, USUAL); // 제목의 식당은 그 페이지에 처음 떠 있는 통지서의 식당과 같다
  if (!n.empty) {
    await write(META.region(n), page(META.region(n), n));
    const old = lastWeek(r), was = old && decide(old, USUAL);
    await writeFile(`${OUT}/r/${r.slug}/calendar.ics`, feed(r, [{ week: r.week, n }, ...(was && !was.empty ? [{ week: old.week, n: was }] : [])], SITE));
  }
  for (const q of r.qs) {
    const f = decide(r, { only: q.kind, ...USUAL });
    if (!f.empty && q.kind !== 'any') await write(META.food(f), page(META.food(f), f, q.kind));
  }
}
const first = decide(regions.find((r) => r.slug === (meta.home || regions[0].slug)) || regions[0], USUAL);
await write(META.home(first), page(META.home(first), first));
const line = headline(found);
await write(META.report(line), sheet(META.report(line), '회식장소결정위원회 조사 보고', '회식 장소를 물을 때는 ‘맛집’이라고 묻지 마십시오', reportHtml(found, meta.week, BASE)));
await write(META.rule(), sheet(META.rule(), '우리 팀 회식장소결정위원회', '회식장소 선정 규정', rulesHtml()));
await writeFile(`${OUT}/404.html`, `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>반송된 통지서</title><link rel="stylesheet" href="${BASE}style.css?v=${V}"><main class="board"><div class="paper"><p class="org">반송</p><p>이 주소로는 통지서를 보낸 적이 없습니다. <a href="${BASE}">처음으로 돌아가 동네를 골라 주십시오.</a></p></div></main></html>`);
// 홈 화면에 놓고 쓸 수 있게 한다
await writeFile(`${OUT}/app.webmanifest`, JSON.stringify({ name: '제가 고른 거 아닙니다', short_name: '회식 통지서', lang: 'ko', start_url: BASE, scope: BASE, display: 'standalone', background_color: '#1d3d33', theme_color: '#1d3d33', icons: [['icon', '180x180'], ['icon-512', '512x512']].map(([f, sizes]) => ({ src: `${BASE}assets/${f}.png`, sizes, type: 'image/png' })) }));
await writeFile(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
await writeFile(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${SITE}${p.path}</loc><lastmod>${p.region.week}</lastmod></url>`).join('')}</urlset>`);
const cards = pages.filter((p) => p.n && p.path !== '/').map((p) => ({ file: `${p.region.slug}${p.kind ? '-' + p.kind : ''}`, title: `${p.region.name}${p.kind ? ' ' + KINDS[p.kind] : ''} 회식 장소`, sub: '결정 통지서', week: weekLabel(p.region.week) }));
cards.push({ file: 'home', title: '세 번째 불만은', sub: '다음 총무', week: weekLabel(meta.week) }, { file: 'report', title: '‘맛집’이라고', sub: '묻지 마십시오', week: weekLabel(meta.week) }, { file: 'rule', title: '회식장소', sub: '선정 규정', week: weekLabel(meta.week) });
await writeFile(`${OUT}/og.json`, JSON.stringify(cards));
await writeFile(`${OUT}/data/meta.json`, JSON.stringify(meta));
console.log(`동네 ${regions.length}곳, 페이지 ${pages.length}개, 측정 ${meta.week}`);
