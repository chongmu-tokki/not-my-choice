// 한 동네의 API 응답을 통지서에 쓰는 모양으로 묶는다.
import { digest } from './digest.mjs';
import { ALSO } from './notice.mjs';

export const LEAVES = { 'places-dining': 'any', 'places-dining-korean': 'korean', 'places-dining-chinese': 'chinese', 'places-dining-japanese': 'japanese', 'places-dining-western': 'western' };
export const CAFE = 'places-cafes';
export const NATIONAL = Object.keys(ALSO).filter((s) => s !== 'date');

export function slugsFor(region) {
  const open = new Set(region.leaves.filter((l) => l.published).map((l) => l.key));
  const out = [...Object.keys(LEAVES), CAFE].filter((k) => open.has(k)).map((k) => `${k}--${region.slug}`);
  if (open.has('places-dining')) out.push(`places-dining--${region.slug}--date-dining`);
  return out;
}

const plain = (s) => String(s).replace(/\s+/g, '');
// 전국 질문의 이름 목록: { 붙여 쓴 이름: [질문, …] }
export function nationalNames(results) {
  const map = new Map();
  for (const r of results) for (const e of digest(r, { keep: 99 }).list) {
    const k = plain(e.name); if (k.length < 2) continue;
    map.set(k, [...(map.get(k) || []), r.question.slug]);
  }
  return map;
}

export function regionData(region, sido, results, national = new Map()) {
  const qs = []; let date = null, cafe = null, week = '';
  for (const r of results) {
    const d = digest(r); if (r.week_start > week) week = r.week_start;
    const [leaf, , topic] = r.question.slug.split('--');
    if (topic === 'date-dining') date = digest(r, { keep: 99 });
    else if (leaf === CAFE) cafe = { slug: d.slug, text: d.text, asked: d.asked, list: d.list.slice(0, 1).map(({ name, hits }) => ({ name, hits })) };
    else if (LEAVES[leaf] && d.list.length) qs.push({ ...d, kind: LEAVES[leaf] });
  }
  const dates = new Set((date?.list || []).map((e) => plain(e.name)));
  for (const q of qs) for (const it of q.list) {
    it.also = [...(dates.has(plain(it.name)) ? ['date'] : []), ...(national.get(plain(it.name)) || [])];
    if (!it.also.length) delete it.also;
    if (it.words && !Object.keys(it.words).length) delete it.words;
  }
  const order = Object.values(LEAVES);
  qs.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return { slug: region.slug, name: region.name_ko, sido, week: week.slice(0, 10), qs, ...(cafe?.list.length ? { cafe } : {}) };
}
