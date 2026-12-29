// data/ 를 읽어 dist/ 에 페이지를 만든다. 동네마다, 동네의 음식마다 주소가 하나씩 생긴다.
import { mkdir, readFile, readdir, rm, writeFile, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { candidates, decide, esc, eun, iga, kindOptions, KINDS, noticeHtml, questionUrl, REASONS, services, weekLabel } from '../src/notice.mjs';
import { SIDO } from '../src/region.mjs';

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
for (const f of ['style.css', 'notice.mjs', 'app.mjs']) await cp(`src/${f}`, `${OUT}/${f}`);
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

function page({ path, region, kind = '', title, desc }) {
  const n = decide(region, { only: kind, people: 8, cap: 30000 });
  const url = SITE + path;
  const og = `${SITE}/og/${region.slug}${kind ? '-' + kind : ''}.jpg`;
  const share = `${region.name} ${kind ? KINDS[kind] + ' ' : ''}회식 장소 결정 통지서`;
  const near = links(bySido.get(region.sido).filter((r) => r.slug !== region.slug));
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: share, url, inLanguage: 'ko', dateModified: region.week, citation: { '@type': 'WebPage', name: 'GenRank.com', url: n.empty ? 'https://www.genrank.com' : questionUrl(n.q.slug) } };
  pages.push({ path, region, kind, n });
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(share)}"><meta property="og:description" content="제가 고른 거 아닙니다. 이의 신청은 두 번까지 받습니다."><meta property="og:url" content="${url}"><meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;800&family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@400;700&display=swap">
<link rel="stylesheet" href="${BASE}style.css"><link rel="icon" href="${BASE}assets/icon.png">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script></head>
<body><main class="board"><div class="two"><div class="left"><p class="memo">회식 장소, 알아서 잡아 봐~ (팀장)</p>
<div class="top"><h1>제가 고른 거<br>아닙니다</h1><img class="rabbit" src="${BASE}assets/rabbit.png" alt="정색한 총무 토끼" width="300" height="496"></div>
<p class="lead">동네만 고르면 AI 답변에 가장 많이 나온 식당으로 회식 장소 결정 통지서를 써 드립니다. 총무는 전달만 하십시오.</p>
<form class="ask" id="ask" onsubmit="return false"><select id="r" aria-label="동네">${options(region.slug)}</select>에서 <input id="n" type="number" inputmode="numeric" min="2" max="99" value="8" aria-label="사람 수">명이 <select id="k" aria-label="음식">${kindOptions(region, kind)}</select> 먹습니다.<br><input id="d" type="datetime-local" aria-label="날짜와 시각">, 한 사람 <input id="cap" type="number" inputmode="numeric" min="0" step="1000" value="30000" aria-label="한 사람 예산">원까지.</form></div>
<div class="right"><div id="doc">${noticeHtml(n, region.week)}</div>
<div class="do"><button id="copy" type="button">단톡방에 보낼 글 복사</button><button id="save" class="plain" type="button">통지서 그림 저장</button><a id="map" class="plain" href="${mapUrl(n)}" target="_blank" rel="noopener">지도에서 찾기</a></div>
<section class="slip" id="slip"><h2>이의 신청서</h2><p>사유를 하나 고르십시오. 받아들여지는 것은 두 번까지입니다.</p><div class="why">${Object.entries(REASONS).map(([k, v]) => `<button type="button" data-why="${k}">${v.label}</button>`).join('')}</div><output id="out" aria-live="polite"></output></section></div></div>
<section class="how"><h2>어떻게 정했나</h2>${how(region, n, kind)}<p>먹고 나서 나눌 때는 <a href="https://claude.ai/artifact/ArnASVpQzaNGDXWjbkE2de#dinner" rel="noopener">총무토끼 회식비 정산기</a>가 한 사람 금액을 계산합니다.</p></section>
${path === '/' ? `<nav class="near"><h2>통지서가 나온 동네 ${ready.size}곳</h2><dl>${[...bySido].map(([s, rs]) => [s, links(rs)]).filter(([, l]) => l).map(([s, l]) => `<div><dt>${esc(s)}</dt><dd>${l}</dd></div>`).join('')}</dl></nav>` : `<nav class="near"><h2>다른 동네의 통지서</h2><dl>${near ? `<div><dt>${esc(region.sido)}</dt><dd>${near}</dd></div>` : ''}<div><dt>전국</dt><dd><a href="${BASE}">처음으로</a></dd></div></dl></nav>`}
</main><div class="note" id="note" role="status"></div>
<script type="application/json" id="state">${JSON.stringify({ base: BASE, site: SITE, kind, region }).replace(/</g, '\\u003c')}</script><script type="module" src="${BASE}app.mjs"></script></body></html>`;
}
const mapUrl = (n) => (n.empty ? '#' : `https://map.naver.com/p/search/${encodeURIComponent(`${n.region.name} ${n.it.name}`)}`);

function how(region, n, kind) {
  if (n.empty) return '';
  const used = kind ? region.qs.filter((q) => q.kind === kind) : region.qs;
  const qs = used.map((q) => `<a href="${questionUrl(q.slug)}" rel="noopener">“${esc(q.text)}”</a>`).join(', ');
  const top = candidates(region, kind).slice(0, 3).map((c) => `${esc(c.name)}(${KINDS[c.q.kind]}) ${c.hits}번`).join(', ');
  return `<p>GenRank.com은 매주 AI 서비스들에 같은 질문을 하고 답변에 나온 이름을 적어 둡니다. 여기서는 ${esc(region.name)}의 질문 ${used.length}개를 씁니다: ${qs}.</p>
<p>${weekLabel(region.week)}까지 네 주 동안의 답변에서 이름이 가장 많이 나온 곳은 ${top}입니다. 답변마다 나오는 식당이 많이 달라서, 1등도 과반이 아닐 때가 많습니다. 맛이나 가격을 잰 순위가 아닙니다. GenRank.com이 매기는 점수 순위와도 다를 수 있습니다. 여기서는 이름이 나온 답변의 수만 셉니다.</p>
<p>출처: <a href="https://www.genrank.com" rel="noopener">GenRank.com</a>, 측정 ${weekLabel(region.week)}. 새 주의 측정이 끝나면 이 페이지도 새로 만들어집니다.</p>`;
}

for (const r of regions) {
  await writeFile(`${OUT}/data/${r.slug}.json`, JSON.stringify(r));
  const n = decide(r, {});
  const where = r.name;
  const write = async (path, o) => { const dir = OUT + path; await mkdir(dir, { recursive: true }); await writeFile(`${dir}index.html`, page({ path, region: r, ...o })); };
  if (!n.empty) await write(`/r/${r.slug}/`, { title: `${where} 회식 장소: ${eun(n.it.name)} 제가 고른 거 아닙니다`, desc: `${where} 회식 장소 결정 통지서. AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나온 ${iga(n.it.name)} 뽑혔습니다. 측정 ${weekLabel(r.week)}, 출처 GenRank.com.` });
  for (const q of r.qs) {
    const m = decide(r, { only: q.kind });
    if (m.empty || q.kind === 'any') continue;
    await write(`/r/${r.slug}/${q.kind}/`, { kind: q.kind, title: `${where} ${KINDS[q.kind]} 회식: ${m.it.name} | 제가 고른 거 아닙니다`, desc: `“${q.text}”에 AI ${services(q.services)}이 가장 많이 말한 곳은 ${m.it.name}. ${where} ${KINDS[q.kind]} 회식 결정 통지서를 바로 받습니다.` });
  }
}
const home = regions.find((r) => r.slug === (meta.home || regions[0].slug)) || regions[0];
await writeFile(`${OUT}/index.html`, page({ path: '/', region: home, title: '제가 고른 거 아닙니다: AI가 정한 회식 장소 결정 통지서', desc: '동네만 고르면 AI 답변에 가장 많이 나온 식당으로 회식 장소 결정 통지서를 써 드립니다. 이의 신청도 받습니다. 출처 GenRank.com.' }));
await writeFile(`${OUT}/404.html`, `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>반송된 통지서</title><link rel="stylesheet" href="${BASE}style.css"><main class="board"><div class="paper"><p class="org">반송</p><p>이 주소로는 통지서를 보낸 적이 없습니다. <a href="${BASE}">처음으로 돌아가 동네를 골라 주십시오.</a></p></div></main></html>`);
await writeFile(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
await writeFile(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${SITE}${p.path}</loc><lastmod>${p.region.week}</lastmod></url>`).join('')}</urlset>`);
await writeFile(`${OUT}/og.json`, JSON.stringify(pages.filter((p) => p.path !== '/').map((p) => ({ file: `${p.region.slug}${p.kind ? '-' + p.kind : ''}`, where: p.region.name, kind: p.kind ? KINDS[p.kind] : '', week: weekLabel(p.region.week) }))));
await writeFile(`${OUT}/data/meta.json`, JSON.stringify(meta));
console.log(`동네 ${regions.length}곳, 페이지 ${pages.length}개, 측정 ${meta.week}`);
