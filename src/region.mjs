// 한 동네의 API 응답을 통지서에 쓰는 모양으로 묶는다.
import { digest } from './digest.mjs';
import { ALSO } from './notice.mjs';

export const LEAVES = { 'places-dining': 'any', 'places-dining-korean': 'korean', 'places-dining-chinese': 'chinese', 'places-dining-japanese': 'japanese', 'places-dining-western': 'western' };
export const CAFE = 'places-cafes';
export const NATIONAL = Object.keys(ALSO).filter((s) => s !== 'date');

// 시도는 짧은 이름으로 부른다. 화면에서 늘어놓는 차례이기도 하다.
export const SIDO = { 서울특별시: '서울', 경기도: '경기', 인천광역시: '인천', 강원특별자치도: '강원', 대전광역시: '대전', 세종특별자치시: '세종', 충청북도: '충북', 충청남도: '충남', 광주광역시: '광주', 전북특별자치도: '전북', 전라남도: '전남', 대구광역시: '대구', 경상북도: '경북', 부산광역시: '부산', 울산광역시: '울산', 경상남도: '경남', 제주특별자치도: '제주' };
const short = (s) => SIDO[s] || s;
// 동네는 질문에 적힌 말로 부른다. 행정 구역이 ‘서구’라도 질문이 “둔산 맛집 추천해 줘”이면 둔산이다.
const called = (text) => /^(.+?) 맛집 추천해 줘/.exec(text || '')?.[1];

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

// 지난 기록에는 한 주에 AI 하나가 한 칸씩 있다. 통지서와 같은 방식(네 주 답변을 합쳐 가장 많이 나온 곳)으로 주마다 1등을 다시 센다.
export function firstsByWeek(history, span = 4) {
  const names = new Map(history.entities.map((e) => [e.id, e.name]));
  const day = (p) => p.week_start.slice(0, 10);
  const cells = history.points.filter((p) => p.model_id !== null); // null은 AI별 칸이 없던 때의 기록이라 뺀다
  const weeks = [...new Set(cells.map(day))].sort();
  return weeks.slice(span - 1).flatMap((week, i) => {
    const from = weeks[i], sum = new Map();
    for (const p of cells) {
      if (!p.mentioned || !names.has(p.entity_id) || day(p) < from || day(p) > week) continue;
      const e = sum.get(p.entity_id) || { name: names.get(p.entity_id), hits: 0, rank: 0, models: new Set() };
      e.hits++; e.rank += p.rank ?? 99; e.models.add(p.model_id); sum.set(p.entity_id, e);
    }
    const [top] = [...sum.values()].sort((a, b) => b.hits - a.hits || a.rank / a.hits - b.rank / b.hits || b.models.size - a.models.size || a.name.localeCompare(b.name, 'ko'));
    return top ? [[week, top.name]] : [];
  });
}

export function regionData(region, sido, results, national = new Map()) {
  const qs = []; let date = null, cafe = null, week = '', name = '';
  for (const r of results) {
    const d = digest(r); if (r.week_start > week) week = r.week_start;
    const [leaf, , topic] = r.question.slug.split('--');
    if (LEAVES[leaf] === 'any' && !topic) name = called(d.text) || '';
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
  return { slug: region.slug, name: name || short(region.name_ko), area: region.name_ko, sido: short(sido), week: week.slice(0, 10), qs, ...(cafe?.list.length ? { cafe } : {}) };
}
