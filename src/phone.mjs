// 위원회가 총무의 휴대폰으로 전화를 건다. 팀장님은 스피커폰으로 듣고, 불만은 번호로 받는다.
// 앞쪽은 통화 원고(글만 만들어서 test/phone.test.mjs가 확인한다), 뒤쪽은 화면과 소리다.
import { native, spokenTime } from './broadcast.mjs';
import { REASONS, where } from './notice.mjs';
import { speaker, wait } from './voice.mjs';

// 번호와 이의 신청 사유. 나머지 번호는 없는 번호다.
export const KEYS = { 1: 'again', 2: 'far', 3: 'full', 4: 'just', 0: 'you' };
const callName = (n) => n.it.name.replace(/\s*\([^)]*\)/g, '');
const place = (n, lead) => [{ show: lead }, { show: callName(n), say: `${callName(n)}. ${callName(n)}입니다.`, big: true, sub: where(n.region) }];

// 받으면 처음 나오는 말
export function greeting(n) {
  const at = spokenTime(n.opt.when), L = [{ show: '회식장소결정위원회입니다.' }, { show: '총무님 옆에 계신 분들도 같이 들어 주십시오.' }];
  if (at) L.push({ show: `${at}${n.people ? `, ${native(n.people)} 명` : ''}.` });
  return [...L, ...place(n, n.step ? '다시 정한 회식 장소는' : '회식 장소는'), { show: '총무는 이 결정에 관여하지 않았습니다.' }];
}

// 번호 안내. 이의 신청을 몇 번 받았는지에 따라 마지막 말이 달라진다.
export function menu(n) {
  return [
    { show: '이의가 있으시면 번호를 눌러 주십시오.' },
    { show: '지난번에 갔으면 1번, 너무 멀면 2번, 예약이 안 되면 3번.', say: '지난번에 갔으면, 일 번. 너무 멀면, 이 번. 예약이 안 되면, 삼 번.' },
    { show: '그냥 별로면 4번, 총무와 통화하시려면 0번.', say: '그냥 별로면, 사 번. 총무와 통화하시려면, 영 번.' },
    { show: ['이의는 두 번까지 받습니다. 세 번째로 누르신 분은 다음 총무가 됩니다.', '이의는 한 번 더 받습니다. 그다음에 누르신 분은 다음 총무가 됩니다.'][n.step] || '지금부터 이의 번호를 누르신 분은 다음 총무가 됩니다.' },
    { show: '이의가 없으시면 끊으셔도 됩니다.' }
  ];
}
const more = { show: '다른 이의가 있으시면 번호를, 없으시면 끊어 주십시오.' };

// 번호를 눌렀을 때의 대답. result는 이의 신청을 처리한 결과다: moved 다시 정함, fired 다음 총무 임명, no 받아들이지 않음
export function reply(key, n, result) {
  const why = REASONS[KEYS[key]];
  if (key === '*') return [...greeting(n), ...menu(n)];
  if (!why) return [{ show: '없는 번호입니다. 회식은 있습니다.' }, more];
  if (key === '0') return [{ show: '총무에게 연결하고 있습니다.' }, { show: '연결 중', dial: 2 }, { show: '총무가 전화를 받지 않습니다.' }, { show: '받더라도 결정할 권한은 없습니다.' }, more];
  if (result === 'fired') return [{ show: '세 번째 이의 신청입니다.' }, { show: '다음 총무', say: '방금 번호를 누르신 분을, 다음 회식 총무로 임명합니다.', big: true, sub: '방금 번호를 누르신 분' }, { show: '축하드립니다. 끊으셔도 취소되지 않습니다.' }];
  if (result === 'moved') return [{ show: `받아들입니다. 사유, ${why.why}.` }, ...place(n, '다시 정한 회식 장소는'), ...menu(n)];
  return [{ show: '기각합니다.', big: true }, { show: '‘그냥’은 사유가 아닙니다.' }, more];
}
// 임명장이 나온 뒤에 걸면 새 총무에게 가는 전화가 된다. 거절하는 번호는 없다.
export const hired = {
  greeting: (who) => [{ show: '회식장소결정위원회입니다.' }, { show: `${who} 님께 알려 드립니다.` }, { show: '다음 총무', say: '다음 회식 총무로 임명되셨습니다.', big: true, sub: `${who} 님` }, { show: '축하드립니다. 박수는 생략합니다.' }, { show: '거절하시려면 5번을 눌러 주십시오.', say: '거절하시려면, 오 번을 눌러 주십시오.' }],
  reply: () => [{ show: '없는 번호입니다. 축하드립니다.' }],
  silent: [[{ show: '말씀이 없으시면 수락으로 적겠습니다.' }], [{ show: '수락으로 적었습니다. 첫 업무는 식당 예약입니다.' }]]
};
export const SILENT = [[{ show: '듣고 계십니까? 말씀이 없으시면 찬성으로 알겠습니다.' }], [{ show: '전원 찬성으로 적었습니다. 이상입니다.' }]];
export const REFUSED = ['거절하셨습니다. 결정은 그대로입니다.\n다시 겁니다.', '세 번 거절하셨습니다.\n문서로 통지합니다.'];
export const DELAY = 10; // 휴대폰을 팀장님 앞에 내려놓을 시간(초)

// ---- 여기부터 화면 ----
const PAD = [['1', '또 거기야'], ['2', '너무 멀어'], ['3', '예약이 안 된대'], ['4', '그냥 별로'], ['5'], ['6'], ['7'], ['8'], ['9'], ['*', '다시 듣기'], ['0', '총무 바꿔'], ['#']];
const HANDSET = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.5 0 1 .4 1 1V20c0 .6-.5 1-1 1A17 17 0 0 1 3 4c0-.6.5-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.4 0 .8-.2 1z"/></svg>';
export const phoneHtml = (seal) => `<dialog id="tel" class="tel" aria-label="위원회 전화">
<section class="t-wait"><p class="count" id="count" aria-live="off">${DELAY}</p><h2>초 뒤에 전화가 옵니다</h2><p>소리를 켜고, 휴대폰을 팀장님 앞에 내려놓으십시오.</p><div class="ctl"><button type="button" id="tnow">지금 걸기</button><button type="button" id="toff" class="quiet">그만두기</button></div></section>
<section class="t-ring"><p class="from">전화가 왔습니다</p><h2>회식장소<br>결정위원회</h2><p id="branch"></p><div class="caller">${seal}</div><p id="refused" role="status"></p><div class="pick"><button type="button" id="tno"><i>${HANDSET}</i>거절</button><button type="button" id="tyes"><i>${HANDSET}</i>받기</button></div></section>
<section class="t-talk"><p class="from">회식장소결정위원회 <time id="clock">00:00</time></p><div class="says"><p id="tline" aria-live="assertive"></p><p id="tsub"></p></div><div class="pad" id="pad">${PAD.map(([k, t]) => `<button type="button" data-key="${k}"${t ? '' : ' class="dead"'}><b>${k}</b><span>${t || ''}</span></button>`).join('')}</div><button type="button" id="tend"><i>${HANDSET}</i>끊기</button></section></dialog>`;

const $ = (id) => document.getElementById(id);
// notice() 지금 통지서, boss() 이미 임명된 새 총무의 이름(없으면 빈 글), appeal(사유) 이의 신청을 처리하고 moved | fired | no 를 돌려줌,
// told() 통화로 통지했을 때, over(통화한 초) 끊은 뒤
export function ringUp({ notice, boss, appeal, told, over }) {
  const box = $('tel'); let s = speaker({ rate: 1, pitch: 1.12 }), stage = '', refused = 0, began = 0, quiet = 0, last = null, lock = null, who = '';
  const timers = new Set(), every = (ms, f) => { const t = setInterval(f, ms); timers.add(t); return t; }, later = (ms, f) => { const t = setTimeout(f, ms); timers.add(t); return t; };
  const clear = () => { for (const t of timers) { clearInterval(t); clearTimeout(t); } timers.clear(); navigator.vibrate?.(0); };
  const go = (name) => { stage = name; box.dataset.stage = name; };
  const line = (l) => { $('tline').className = l.big ? 'big' : ''; $('tline').textContent = l.show; $('tsub').textContent = l.sub || ''; };
  navigator.wakeLock?.request('screen').then((l) => { lock = l; if (!s) l.release(); }, () => {}); // 기다리는 동안 화면이 꺼지면 전화가 오지 않는다

  function count() {
    let left = DELAY; go('wait'); $('count').textContent = left;
    every(1000, () => { left--; if (left <= 0) ring(); else $('count').textContent = left; });
  }
  function ring() {
    clear(); s.mute(); go('ring'); $('branch').textContent = `${where(notice().region)} 회식 담당`;
    const once = () => { s.bell(1.5); navigator.vibrate?.([700, 200, 700]); };
    once(); every(2900, once); later(29000, () => { $('refused').textContent = ''; hang(); });
  }
  async function refuse() {
    clear(); s.mute(); refused++;
    $('refused').textContent = REFUSED[refused < 3 ? 0 : 1];
    go('refused'); later(refused < 3 ? 2600 : 2200, () => { $('refused').textContent = ''; if (refused < 3) ring(); else hang(); });
  }
  function talk() {
    clear(); s.mute(); go('talk'); began = Date.now(); who = boss(); told();
    const tick = () => { const t = Math.floor((Date.now() - began) / 1000); $('clock').textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
    tick(); every(1000, tick); speak(who ? hired.greeting(who) : [...greeting(notice()), ...menu(notice())]);
  }
  // 원고를 읽고, 그 뒤로 아무 번호도 누르지 않으면 찬성으로 본다
  async function speak(lines, then) {
    clearTimeout(last); if (!(await s.say(lines, line))) return;
    if (then) { then(); return; }
    const S = who ? hired.silent : SILENT;
    last = later(7000, () => { if (quiet++) speak(S[1], hang); else speak(S[0]); });
  }
  function press(key) {
    if (stage !== 'talk') return;
    clearTimeout(last); s.hush(); s.key(key); navigator.vibrate?.(30); quiet = 0;
    if (who) { later(260, () => speak(key === '*' ? hired.greeting(who) : hired.reply())); return; }
    const why = KEYS[key], result = why ? appeal(why) : '';
    later(260, () => speak(reply(key, notice(), result), result === 'fired' ? hang : null));
    if (result === 'fired') go('end'); // 임명된 뒤에는 번호가 먹지 않는다
  }
  function hang() { if (box.open) box.close(); }
  function closed() { clear(); s.close(); s = null; lock?.release?.(); go(''); over(Math.floor(began ? (Date.now() - began) / 1000 : 0)); }

  $('tnow').onclick = ring; $('toff').onclick = $('tend').onclick = hang; $('tno').onclick = refuse; $('tyes').onclick = talk;
  $('pad').onclick = (e) => { const b = e.target.closest('[data-key]'); if (b) press(b.dataset.key); };
  box.onkeydown = (e) => { if (stage === 'talk' && /^[0-9*#]$/.test(e.key)) press(e.key); };
  box.addEventListener('close', closed, { once: true });
  box.showModal(); count();
}
