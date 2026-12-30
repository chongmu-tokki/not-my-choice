// 이번 주 자료를 data/ 에 받는다. 열쇠는 환경 변수 GENRANK_API_KEY 로만 받고, 답변 글은 저장하지 않는다.
//   1. 지금 떠 있는 사이트(SITE_URL)에 자료가 있으면 먼저 그것을 가져온다.
//   2. 새 주의 측정이 끝났을 때만 API에 묻는다. FORCE=1 이면 무조건 묻는다.
//      일요일은 측정하는 날이라 1분 10번, 하루 100번으로 줄어든다. 자료가 있으면 월요일까지 기다린다.
// 도중에 멈춰도 받은 동네까지는 새 자료, 나머지는 지난주 자료로 남는다.
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { firsts } from '../src/digest.mjs';
import { NATIONAL, nationalNames, picksByWeek, regionData, slugsFor } from '../src/region.mjs';

const API = (process.env.GENRANK_API || 'https://www.genrank.com/api/v2').replace(/\/$/, '');
const KEY = process.env.GENRANK_API_KEY || '';
const SITE = (process.env.SITE_URL || '').replace(/\/$/, '');
const DATA = process.env.DATA_DIR || 'data';
const GAP = +(process.env.GAP_MS ?? 2100); // 1분에 30번을 넘지 않게
const TRIES = 5;
const SUNDAY = new Date(+new Date(process.env.NOW || Date.now()) + 9 * 36e5).getUTCDay() === 0; // 한국 시간
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class Quota extends Error {}

let last = 0, calls = 0;
export async function api(path, params = {}) {
  const url = `${API}${path}?${new URLSearchParams({ language: 'ko', ...params })}`;
  for (let i = 0; ; i++) {
    await sleep(Math.max(0, last + GAP - Date.now()));
    last = Date.now(); calls++;
    let res, body;
    try {
      res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(30000) });
      body = await res.json();
    } catch (e) { if (i >= TRIES) throw new Error(`${path}: ${e.name}`); await sleep(1000 * 2 ** i); continue; }
    if (res.ok) return body;
    if (body.code === 'QUOTA_EXCEEDED') throw new Quota(`${path}: 오늘 쓸 수 있는 횟수를 다 썼다`);
    if ((res.status === 429 || res.status >= 500) && i < TRIES) { await sleep(Math.min(90, +res.headers.get('retry-after') || 2 ** i) * 1000); continue; }
    throw new Error(`${path}: ${res.status} ${body.code || ''}`);
  }
}

const local = async (f) => { try { return JSON.parse(await readFile(`${DATA}/${f}`, 'utf8')); } catch { return null; } };
const save = (f, v) => writeFile(`${DATA}/${f}`, JSON.stringify(v));

async function restore() {
  if (!SITE) return;
  const get = async (f) => { const r = await fetch(`${SITE}/data/${f}`, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
  try {
    const meta = await get('meta.json');
    for (let i = 0; i < meta.regions.length; i += 10) await Promise.all(meta.regions.slice(i, i + 10).map(async ({ slug }) => save(`regions/${slug}.json`, await get(`${slug}.json`))));
    await save('meta.json', meta);
    try { await save('history.json', await get('history.json')); } catch { /* 지난 기록이 아직 없던 때의 사이트 */ }
    console.log(`떠 있는 사이트에서 ${meta.regions.length}곳을 가져왔다 (${meta.week})`);
  } catch (e) { console.log(`떠 있는 사이트에는 자료가 없다 (${e.message})`); }
}

// 동네마다 “맛집 추천해 줘”에 AI 하나하나가 첫 번째로 댄 이름을 주마다 받는다. 주가 바뀔 때 한 번만, 동네 하나에 한 번 묻는다.
async function past(slugs, week) {
  const old = await local('history.json');
  if (old?.v === 4 && old.week === week) return false;
  const out = {};
  try {
    for (const slug of slugs) {
      const h = await api(`/questions/places-dining--${slug}/history`, { region_id: slug, weeks: 26 });
      out[slug] = picksByWeek(h);
      // 모두 기록 밖의 곳을 댄 주는 서로 같은 곳이었는지 알 수 없으므로, 그 주의 답변을 직접 본다
      for (const [w, picks] of Object.entries(out[slug])) if (Object.values(picks).every((x) => !x)) Object.assign(picks, Object.fromEntries(firsts(await api(`/questions/places-dining--${slug}/results`, { region_id: slug, week: w }))));
    }
  } catch (e) { if (!(e instanceof Quota)) throw e; console.log(`${e.message}. 지난 기록은 다음에 받는다`); return false; }
  await save('history.json', { v: 4, week, models: Object.fromEntries((await api('/models', { scope: 'regional' })).models.map((m) => [m.model_id, m.name])), regions: out });
  console.log(`위원별 기록: 동네 ${Object.keys(out).length}곳, 주 ${new Set(Object.values(out).flatMap(Object.keys)).size}개`);
  return true;
}

async function done(changed) {
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
  console.log(`요청 ${calls}번, 바뀜 ${changed}`);
}

async function main() {
  await mkdir(`${DATA}/regions`, { recursive: true });
  if (!(await local('meta.json'))) await restore();
  const before = await local('meta.json');
  if (!KEY) { if (before) return done(false); throw new Error('GENRANK_API_KEY 가 없다'); }
  if (SUNDAY && before && !process.env.FORCE) { console.log('일요일은 측정하는 날이라 묻지 않는다'); return done(false); }

  const { runs } = await api('/runs', { scope: 'regional', weeks: 4 });
  const week = runs.filter((r) => r.status === 'completed').map((r) => r.week_start.slice(0, 10)).sort().pop();
  if (!week) throw new Error('끝난 측정이 없다');
  if (before?.week === week && !before.partial && !process.env.FORCE) return done(await past(before.regions.map((r) => r.slug), week));

  const { regions } = await api('/regions');
  const byId = new Map(regions.map((r) => [r.id, r]));
  const sidoOf = (r) => { let x = r; while (x.parent_id && byId.has(x.parent_id)) x = byId.get(x.parent_id); return x.name_ko; };
  const open = regions.filter((r) => slugsFor(r).some((s) => s.startsWith('places-dining')));
  const national = nationalNames((await api('/questions/results', { slugs: NATIONAL.join(',') })).results);

  const list = []; let partial = false, fresh = 0;
  for (const r of open) {
    const old = await local(`regions/${r.slug}.json`);
    if (old?.week === week && !process.env.FORCE) { list.push({ slug: r.slug }); continue; }
    if (!partial) {
      try {
        const { results } = await api('/questions/results', { region_id: r.slug, slugs: slugsFor(r).join(',') });
        const d = regionData(r, sidoOf(r), results, national);
        if (old && old.week < d.week) d.prev = { week: old.week, qs: old.qs }; else if (old?.prev) d.prev = old.prev; // 한 주 전 것까지만 둔다
        if (d.qs.length) { await save(`regions/${r.slug}.json`, d); list.push({ slug: r.slug }); fresh++; }
        continue;
      } catch (e) { if (!(e instanceof Quota)) throw e; partial = true; console.log(e.message); }
    }
    if (old) list.push({ slug: r.slug });
  }
  if (!list.length) throw new Error('받은 동네가 없다');
  if (partial && !fresh && before) return done(false);
  const home = list.some((r) => r.slug === 'seoul-gangnam') ? 'seoul-gangnam' : list[0].slug;
  await save('meta.json', { week, home, regions: list, ...(partial ? { partial } : {}) });
  console.log(`${week} 주, 동네 ${list.length}곳`);
  if (!partial) await past(list.map((r) => r.slug), week);
  return done(true);
}
try { await main(); } catch (e) {
  if (!(e instanceof Quota) || !(await local('meta.json'))) throw e;
  console.log(`${e.message}. 있던 자료로 둔다`); await done(false);
}
