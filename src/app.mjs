import { chatText, decide, howHtml, kindOptions, MAX_APPEAL, noticeHtml, REASONS, weekLabel, where, won } from './notice.mjs';

const $ = (id) => document.getElementById(id);
const boot = JSON.parse($('state').textContent);
const cache = new Map([[boot.region.slug, boot.region]]);
const query = new URLSearchParams(location.search);
const st = { r: boot.region.slug, step: 0, used: [] };

// 주소에 적힌 조건을 되살린다. 단톡방에서 받은 사람도 같은 통지서를 본다.
function restore() {
  if (query.has('n')) $('n').value = Math.min(99, Math.max(2, +query.get('n') || 8));
  if (query.has('c')) $('cap').value = Math.max(0, +query.get('c') || 0);
  $('d').value = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(query.get('d') || '') ? query.get('d') : tomorrowSeven();
  st.step = Math.min(MAX_APPEAL, Math.max(0, +query.get('s') || 0));
  st.used = (query.get('o') || '').split('.').filter((k) => REASONS[k]);
}
function tomorrowSeven() {
  const d = new Date(Date.now() + 864e5), p = (v) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T19:00`;
}
const options = () => ({ people: +$('n').value || 0, cap: +$('cap').value || 0, when: $('d').value, only: $('k').value, step: st.step });

function link() {
  const q = new URLSearchParams({ n: $('n').value, d: $('d').value, c: $('cap').value || '0' });
  if (st.step) q.set('s', st.step);
  if (st.used.length) q.set('o', st.used.join('.'));
  return `${boot.site}/r/${st.r}/${$('k').value ? $('k').value + '/' : ''}?${q}`;
}

let now = null;
function draw(stamp) {
  const region = cache.get(st.r);
  now = decide(region, options());
  $('doc').innerHTML = noticeHtml(now, region.week);
  $('doc').className = stamp && !now.empty ? 'stamp' : '';
  $('how').innerHTML = howHtml(region, $('k').value);
  if (!now.empty) $('map').href = `https://map.naver.com/p/search/${encodeURIComponent(`${region.name} ${now.it.name}`)}`;
  for (const b of ['copy', 'save']) $(b).disabled = now.empty;
  const closed = now.empty || now.last;
  document.querySelectorAll('[data-why]').forEach((b) => { b.disabled = closed && REASONS[b.dataset.why].ok; });
  if (now.last && !now.empty && st.step) $('out').textContent = '이의 신청은 여기까지입니다. 이제 바꿀 수 없습니다.';
}

async function pick(slug) {
  st.step = 0; st.used = []; $('out').textContent = '';
  if (!cache.has(slug)) {
    $('doc').innerHTML = '<div class="paper none"><h2>통지서를 가져오는 중입니다</h2><p>잠시만 기다려 주십시오.</p></div>';
    const stop = new AbortController(); const t = setTimeout(() => stop.abort(), 9000);
    try {
      const res = await fetch(`${boot.base}data/${slug}.json`, { signal: stop.signal });
      if (!res.ok) throw new Error(String(res.status));
      cache.set(slug, await res.json());
    } catch {
      $('doc').innerHTML = '<div class="paper none"><h2>통지서가 오다가 멈췄습니다</h2><p>인터넷 연결을 확인하고 다시 눌러 주십시오. 총무 잘못은 아닙니다.</p><p><button type="button" id="again">다시 가져오기</button></p></div>';
      $('again').onclick = () => pick(slug);
      return;
    } finally { clearTimeout(t); }
  }
  st.r = slug; $('k').innerHTML = kindOptions(cache.get(slug), $('k').value); draw(true);
}
function say(t) { const n = $('note'); n.textContent = t; n.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => n.classList.remove('on'), 2200); }

$('r').addEventListener('change', (e) => pick(e.target.value));
for (const id of ['n', 'd', 'cap']) $(id).addEventListener('input', () => draw(false));
$('k').addEventListener('change', () => { st.step = 0; st.used = []; $('out').textContent = ''; draw(true); });
document.querySelectorAll('[data-why]').forEach((b) => b.addEventListener('click', () => {
  const v = REASONS[b.dataset.why];
  if (!v.ok) { $('out').textContent = v.why; return; }
  if (now.last) return;
  st.step++; st.used.push(b.dataset.why);
  $('out').textContent = `받아들입니다. 사유: ${v.why}. 재결정 통지서(${st.step + 1}차)를 보냈습니다.`;
  draw(true);
  $('doc').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}));
$('copy').addEventListener('click', async () => {
  const text = chatText(now, now.region.week, link());
  try { await navigator.clipboard.writeText(text); say('복사했습니다. 단톡방에 붙여 넣고 폰을 내려놓으십시오.'); } catch {
    const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove();
    say(ok ? '복사했습니다.' : '복사가 막혀 있습니다. 통지서 그림을 저장해 보내 주십시오.');
  }
});
$('save').addEventListener('click', async () => {
  await document.fonts.ready;
  const c = paint(now), blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `회식장소결정통지_${now.region.name}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});

// 통지서를 1080×1350 그림으로 그린다.
function paint(n) {
  const W = 1080, H = 1350, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
  const F = '"Nanum Myeongjo","AppleMyungjo","Batang",serif';
  const put = (s, X, Y, size, bold, align = 'left', color = '#1b1b1a') => { x.font = `${bold ? 800 : 400} ${size}px ${F}`; x.textAlign = align; x.fillStyle = color; x.fillText(s, X, Y); };
  const wrap = (s, size, max) => { x.font = `400 ${size}px ${F}`; const out = []; let l = ''; for (const w of s.split(' ')) { if (l && x.measureText(l + ' ' + w).width > max) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } return [...out, l]; };
  const rule = (Y, t) => { x.fillStyle = '#1b1b1a'; x.fillRect(80, Y, W - 160, t); };
  x.fillStyle = '#1d3d33'; x.fillRect(0, 0, W, H); x.fillStyle = '#fdfcf8'; x.fillRect(36, 36, W - 72, H - 72);
  put('우리 팀 회식장소결정위원회', W / 2, 130, 42, 1, 'center');
  put('수신   우리 팀 전원', 80, 214, 32); put(`제목   회식 장소 ${n.step ? `재결정(${n.step + 1}차)` : '결정'} 통지`, 80, 264, 32, 1); rule(290, 4);
  let Y = 356; put('회식 장소를 아래와 같이 정하였기에 통지합니다.', 80, Y, 31); Y += 92;
  let size = 84; do { x.font = `800 ${size}px ${F}`; size -= 4; } while (x.measureText(n.it.name).width > W - 170 && size > 36);
  put(n.it.name, 80, Y, size + 4, 1); Y += 52; put(`${where(n.region)} · ${n.kind}`, 80, Y, 30, 0, 'left', '#5b574f'); Y += 58;
  for (const [k, v] of [['일시', n.when], ['인원', n.people && `${n.people}명`], ['예산', n.cap && `한 사람 ${won(n.cap)}원까지`]]) if (v) { put(k, 80, Y, 31); put(v, 180, Y, 31, 1); Y += 48; }
  Y += 22;
  for (const s of [`이유: ${n.why} ${n.order}`, ...n.notes.slice(0, 2)]) { for (const l of wrap(s, 28, W - 160)) { put(l, 80, Y, 28); Y += 42; } Y += 14; }
  put('총무는 이 결정에 관여하지 않았습니다.  끝.', 80, Math.min(Y + 12, 1090), 32, 1);
  put('회식장소결정위원회', W / 2 - 30, 1190, 40, 1, 'center');
  x.save(); x.translate(W / 2 + 208, 1172); x.rotate(-0.07); x.globalCompositeOperation = 'multiply'; x.strokeStyle = '#c8281e'; x.lineWidth = 7; x.strokeRect(-62, -62, 124, 124); ['제가', '고른거', '아닙니다'].forEach((s, i) => put(s, 0, -22 + i * 36, 29, 1, 'center', '#c8281e')); x.restore();
  rule(1238, 3); put(`측정 ${weekLabel(n.region.week)} · 출처: GenRank.com`, 80, 1282, 25);
  return c;
}

restore(); draw(false);
