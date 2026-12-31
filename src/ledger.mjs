// 회식 대장. 이 기기(localStorage)에만 남고 어디로도 보내지 않는다.
const KEY = 'not-my-choice/ledger', MAX = 12;
export const all = (store = globalThis.localStorage) => {
  try { const v = JSON.parse(store.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((e) => /^\d{4}-\d\d-\d\d/.test(e?.d) && e.t && e.name && /^\/r\//.test(e.u)) : []; } catch { return []; }
};
const put = (v, store) => { try { store.setItem(KEY, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저에서는 대장 없이 쓴다 */ } };
// 같은 날 회식은 한 줄만 남긴다. 다시 정하면 새 장소로 바뀐다.
export function add(e, store = globalThis.localStorage) {
  const day = (x) => x.d.slice(0, 10);
  put([e, ...all(store).filter((x) => day(x) !== day(e))].sort((a, b) => b.d.localeCompare(a.d)).slice(0, MAX), store);
}
export const remove = (d, store = globalThis.localStorage) => put(all(store).filter((x) => x.d !== d), store);
// 고른 날짜보다 앞선 회식 가운데 가장 최근 것
export const lastBefore = (when, store = globalThis.localStorage) => all(store).find((e) => e.d.slice(0, 10) < String(when || '9999').slice(0, 10)) || null;

// 지난번에 고른 동네, 인원, 예산, 음식. 다시 열면 이 조건으로 바로 통지서가 나온다. 이것도 이 기기에만 남는다.
const LAST = 'not-my-choice/last';
export const remember = (v, store = globalThis.localStorage) => { try { store.setItem(LAST, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } };
export function recall(store = globalThis.localStorage) {
  try { const v = JSON.parse(store.getItem(LAST) || 'null'); return v && /^[a-z0-9-]+$/.test(v.r) ? v : null; } catch { return null; }
}
