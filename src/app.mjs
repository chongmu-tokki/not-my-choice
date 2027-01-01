import { alsoHtml, boss, chatText, dateLine, decide, howHtml, kindOptions, letterHtml, letterText, MAX_APPEAL, noticeHtml, PRICE, REASONS, weekLabel } from './notice.mjs';
import { letterScript, play, script } from './broadcast.mjs';
import { feedHtml, ics } from './calendar.mjs';
import { paintLetter, paintNotice, picture } from './paint.mjs';
import { ringUp } from './phone.mjs';
import * as ledger from './ledger.mjs';
import { behind, brokenHtml, LATE, late, NO_COPY, PATIENCE, waitingHtml } from './trouble.mjs';

const $ = (id) => document.getElementById(id);
const boot = JSON.parse($('state').textContent);
const cache = new Map([[boot.region.slug, boot.region]]);
const query = new URLSearchParams(location.search);
const list = (k) => (query.get(k) || '').split('.').filter(Boolean);
// 이의 신청으로 취소된 곳(cut), 사유(used), 신청인(by), 이미 통지한 곳(pin)과 그때의 자료(week)
const st = { r: boot.region.slug, cut: [], used: [], by: [], pin: '', week: '', skip: null };
let now = null; // 지금 화면에 있는 통지서

// 주소에 적힌 조건을 되살린다. 단톡방에서 받은 사람도 같은 통지서를 본다.
function restore() {
  if (query.has('n')) $('n').value = Math.min(99, Math.max(2, +query.get('n') || 8));
  if (query.has('c')) $('cap').value = comma(query.get('c'));
  $('d').value = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(query.get('d') || '') ? query.get('d') : tomorrowSeven();
  if (query.has('x')) st.skip = list('x').slice(0, MAX_APPEAL + 1); // 인수인계서로 받은 첫 통지서에는 지난번에 나온 곳만 실려 온다
  if (!query.has('w')) return;
  Object.assign(st, { week: query.get('w'), pin: query.get('p') || '', cut: list('z').slice(0, MAX_APPEAL), used: list('o').filter((k) => REASONS[k]?.ok).slice(0, MAX_APPEAL + 1), by: (query.get('b') || '').split('.').map(clean) });
  st.skip ||= []; // 받은 통지서에는 내 대장을 섞지 않는다
}
// 예산은 30,000처럼 쉼표를 찍어 보여 주고, 셀 때는 뺀다
const digits = (v) => +String(v).replace(/\D/g, '').slice(0, 7) || 0;
const comma = (v) => digits(v).toLocaleString('ko-KR');
const clean = (s) => String(s || '').replace(/[^0-9A-Za-z가-힣 ]/g, '').trim().slice(0, 10);
function tomorrowSeven() {
  const d = new Date(Date.now() + 864e5), p = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T19:00`;
}
// 넓은 화면에서는 결정과 단추를 문장 바로 아래에, 휴대폰에서는 통지서를 넘기는 동안 화면 아래에 둔다
const wide = matchMedia('(min-width:900px)');
const seat = () => $(wide.matches ? 'fresh' : 'doc').after($('first'));
wide.addEventListener('change', seat);
seat();
const forget = () => Object.assign(st, { cut: [], used: [], by: [], pin: '', week: '', skip: null });
const skip = () => st.skip || [ledger.lastBefore($('d').value)?.t].filter(Boolean); // 남이 보낸 통지서에는 내 대장을 섞지 않는다
const options = () => ({ people: +$('n').value || 0, cap: digits($('cap').value), when: $('d').value, only: $('k').value, cut: st.cut, used: st.used, by: st.by, pin: st.pin, week: st.week, skip: skip() });
const fired = () => st.used.length > MAX_APPEAL;

function link() {
  const q = new URLSearchParams({ n: $('n').value, d: $('d').value, c: digits($('cap').value), w: now.kept ? st.week : now.region.week, p: now.tag });
  if (st.cut.length) q.set('z', st.cut.join('.'));
  if (st.used.length) q.set('o', st.used.join('.'));
  if (st.by.some(Boolean)) q.set('b', st.by.join('.'));
  if (skip().length) q.set('x', skip().join('.'));
  return `${boot.site}/r/${st.r}/${$('k').value ? $('k').value + '/' : ''}?${q}`;
}

function draw(stamp) {
  const region = cache.get(st.r);
  now = decide(region, options());
  const letter = fired() && !now.empty;
  $('doc').innerHTML = letter ? letterHtml(now, { base: boot.base }) : noticeHtml(now, now.kept ? st.week : region.week, { base: boot.base });
  $('doc').className = stamp && !now.empty ? 'stamp' : '';
  $('how').innerHTML = howHtml(region, $('k').value, boot.base);
  $('also').innerHTML = alsoHtml(region, $('k').value, boot.base);
  $('weekly').innerHTML = feedHtml(region, boot.site);
  if (!now.empty) $('map').href = `https://map.naver.com/p/search/${encodeURIComponent(`${region.name} ${now.it.name}`)}`;
  for (const b of ['ring', 'air', 'send', 'copy', 'save']) $(b).disabled = now.empty;
  $('cal').hidden = $('map').hidden = now.empty || letter;
  $('cal').disabled = !$('d').value;
  $('slip').classList.toggle('over', letter); $('slip').dataset.step = Math.min(st.used.length, MAX_APPEAL); $('undo').hidden = !st.used.length;
  $('price').textContent = PRICE[now.step || 0];
  if (letter && !$('out').textContent) $('out').textContent = `${boss(now)} 님을 다음 총무로 임명했습니다.`; // 주소로 받은 임명장
  $('now').textContent = now.empty ? '' : letter ? `다음 총무는 ${boss(now)} 님입니다` : `결정: ${now.it.name}`;
  $('fresh').textContent = stale(region);
  drawLedger();
}
// 고른 조건을 이 기기에 적어 두고, 다음에 첫 화면을 열면 그 동네부터 보여 준다
const keep = () => ledger.remember({ r: st.r, n: $('n').value, c: digits($('cap').value), k: $('k').value });

// 새 자료를 받지 못했으면 화면에서 알린다. API가 멈추면 사이트는 마지막 자료로 남기 때문이다.
function stale(region) {
  if (region.week < boot.week) return behind(region.name, weekLabel(region.week));
  return Date.now() - Date.parse(region.week) > LATE * 864e5 ? late(weekLabel(region.week)) : '';
}

async function pick(slug) {
  forget(); $('out').textContent = '';
  if (!cache.has(slug)) {
    $('doc').innerHTML = waitingHtml();
    try {
      const res = await fetch(`${boot.base}data/${slug}.json`, { signal: AbortSignal.timeout(PATIENCE) });
      if (!res.ok) throw new Error(String(res.status));
      cache.set(slug, await res.json());
    } catch {
      $('doc').innerHTML = brokenHtml();
      $('again').onclick = () => pick(slug);
      return;
    }
  }
  st.r = slug; $('k').innerHTML = kindOptions(cache.get(slug), $('k').value); draw(true); keep();
}
function say(t) { const n = $('note'); n.textContent = t; n.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => n.classList.remove('on'), 2600); }
const show = (el) => el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

$('r').addEventListener('change', (e) => pick(e.target.value));
$('cap').addEventListener('input', () => { $('cap').value = comma($('cap').value); });
for (const id of ['n', 'd', 'cap']) $(id).addEventListener('input', () => { st.pin = ''; draw(false); keep(); });
$('k').addEventListener('change', () => { forget(); $('out').textContent = ''; draw(true); keep(); });

// 이의 신청. 두 번까지는 다음 곳으로 다시 정하고, 세 번째 신청인은 다음 총무가 된다.
// 종이에 적어도, 전화로 번호를 눌러도 여기로 온다. 돌려주는 값: moved 다시 정함, fired 임명, no 받아들이지 않음
function appeal(key, who = '') {
  const v = REASONS[key];
  if (now.empty || fired()) return 'no';
  if (!v.ok) { $('out').textContent = v.why; return 'no'; }
  st.by.length = st.used.length; st.by.push(who); st.used.push(key); st.pin = '';
  if (st.cut.length < MAX_APPEAL && now.left > 0) {
    st.skip = skip(); st.cut.push(now.tag);
    $('out').textContent = `받아들입니다. 사유: ${v.why}. 재결정 통지서(${st.cut.length + 1}차)로 바꿨습니다. 단톡방에 다시 보내십시오.`;
  } else {
    while (st.used.length <= MAX_APPEAL) { st.used.splice(-1, 0, st.used[0]); st.by.splice(-1, 0, ''); } // 고를 곳이 먼저 떨어져도 임명장으로 간다
    $('out').textContent = `${who || '세 번째 신청인'} 님을 다음 총무로 임명합니다. 축하드립니다.`;
  }
  draw(true); return fired() ? 'fired' : 'moved';
}
document.querySelectorAll('[data-why]').forEach((b) => b.addEventListener('click', () => { if (appeal(b.dataset.why, clean($('who').value)) !== 'no') show($('doc')); }));
$('undo').addEventListener('click', () => { forget(); $('out').textContent = ''; draw(true); show($('doc')); });

// 전달하기. 전달한 통지서만 회식 대장에 적는다.
const message = () => (fired() ? letterText(now, link()) : chatText(now, now.kept ? st.week : now.region.week, link()));
function record() { if (!fired() && !now.empty && $('d').value) { ledger.add({ d: $('d').value, t: now.tag, name: now.it.name, place: now.region.name, u: link().slice(boot.site.length) }); drawLedger(); } }
async function copy() {
  const text = message();
  try { await navigator.clipboard.writeText(text); say('복사했습니다. 단톡방에 붙여 넣고 폰을 내려놓으십시오.'); } catch {
    const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove();
    say(ok ? '복사했습니다.' : NO_COPY);
  }
  record();
}
$('copy').addEventListener('click', copy);
$('send').addEventListener('click', async () => {
  if (!navigator.share) return copy();
  try { await navigator.share({ text: message() }); record(); } catch (e) { if (e.name !== 'AbortError') copy(); }
});
const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
$('save').addEventListener('click', async () => {
  const c = await picture(() => (fired() ? paintLetter(now) : paintNotice(now, now.kept ? st.week : now.region.week)));
  const blob = await new Promise((r) => c.toBlob(r, 'image/png')), name = `${fired() ? '총무임명장' : '회식장소결정통지'}_${now.region.name}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* 창을 닫았다 */ } } else download(blob, name);
  record();
});
$('cal').addEventListener('click', () => { const s = ics(now, link()); if (s) { download(new Blob([s], { type: 'text/calendar;charset=utf-8' }), `회식_${now.it.name}.ics`); record(); say('일정 파일을 만들었습니다. 열면 달력에 들어갑니다.'); } });

// 사내 방송
let stop = null;
function air() {
  const lines = fired() ? letterScript(boss(now), now) : script(now), tv = $('tv');
  if (!lines.length) return;
  tv.classList.remove('done'); if (!tv.open) tv.showModal();
  $('stop').textContent = '방송 멈추기'; $('replay').hidden = true;
  const line = (l) => { $('line').className = l.big ? 'big' : ''; $('line').textContent = l.show; $('sub').textContent = l.sub || ''; tv.classList.remove('beat'); void tv.offsetWidth; tv.classList.add('beat'); };
  stop?.(); stop = play(lines, { onLine: line, onEnd: () => { line(lines.find((l) => l.big)); tv.classList.add('done'); $('stop').textContent = '닫기'; $('replay').hidden = false; } });
  record();
}
$('air').addEventListener('click', air); $('replay').addEventListener('click', air);
$('stop').addEventListener('click', () => $('tv').close());
$('tv').addEventListener('close', () => { stop?.(); stop = null; });

// 회식 대장. 이 기기에만 적고, 지난번에 간 곳은 다음 심사에서 뺀다.
function drawLedger() {
  const all = ledger.all(); $('book').hidden = !all.length;
  $('rows').replaceChildren(...all.map((e) => {
    const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('button');
    a.href = boot.base.replace(/\/$/, '') + e.u; a.textContent = e.name; b.type = 'button'; b.textContent = '지우기'; b.setAttribute('aria-label', `${e.name} 지우기`);
    b.onclick = () => { ledger.remove(e.d); draw(false); };
    li.append(`${dateLine(e.d.slice(0, 10))} `, a, ` (${e.place}) `, b); return li;
  }));
}

// 위원회 전화. 통화가 끝나면 종이에도 같은 결정이 남는다
$('ring').addEventListener('click', () => ringUp({ notice: () => now, boss: () => (fired() ? boss(now) : ''), appeal, told: record, over: (sec) => { show($('doc')); if (sec) say(`통화 ${Math.floor(sec / 60) ? `${Math.floor(sec / 60)}분 ` : ''}${sec % 60}초. ${fired() ? '임명장과 인수인계서가 나왔습니다.' : '전화로 통지했습니다.'}`); } }));

restore(); draw(false);
const last = location.pathname === boot.base && !location.search && ledger.recall();
if (last) { $('n').value = Math.min(99, Math.max(2, +last.n || 8)); $('cap').value = comma(last.c || 30000); $('k').value = last.k || ''; if ([...$('r').options].some((o) => o.value === last.r)) { $('r').value = last.r; pick(last.r); } }
