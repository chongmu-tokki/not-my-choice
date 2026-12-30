// 총무 대신 휴대폰이 발표한다. 차임벨은 그 자리에서 만들고, 말은 기기에 든 한국어 목소리가 읽는다.
// 목소리가 없는 기기에서는 글자만 차례로 띄운다.
import { vote, where } from './notice.mjs';

const TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
const ONES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
// 24 → 스물네, 20 → 스무. ‘개’, ‘명’, ‘시’ 앞에 붙는 말이다.
export function native(n) {
  if (!(n > 0 && n < 100)) return String(n);
  if (n === 20) return '스무';
  return TENS[Math.floor(n / 10)] + ONES[n % 10];
}

export function spokenTime(iso) {
  const m = /^\d{4}-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(iso || '');
  if (!m) return '';
  const day = ['일', '월', '화', '수', '목', '금', '토'][new Date(Date.UTC(+iso.slice(0, 4), +m[1] - 1, +m[2])).getUTCDay()];
  let s = `${+m[1]}월 ${+m[2]}일 ${day}요일`;
  if (m[3]) { const h = +m[3]; s += ` ${h < 12 ? '오전' : h < 18 ? '낮' : '저녁'} ${native(h % 12 || 12)} 시${+m[4] ? ` ${+m[4]}분` : ''}`; }
  return s;
}

// 방송 원고. show는 화면에 크게 뜨는 글, say는 읽는 말이다.
export function script(n, team = '우리 팀') {
  if (n.empty) return [];
  const name = n.it.name.replace(/\s*\([^)]*\)/g, ''), at = spokenTime(n.opt.when);
  const L = [{ show: '아, 아. 알려 드립니다.' }];
  L.push({ show: `${team} 회식 장소가 ${n.step ? '다시 ' : ''}정해졌습니다.` });
  if (at) L.push({ show: at });
  L.push({ show: `장소는`, say: '장소는.' }, { show: name, say: `${name}. ${name}입니다.`, big: true, sub: where(n.region) });
  const v = vote(n.q);
  L.push(n.none ? { show: '모두 심사에서 탈락하여 가장 많이 나온 곳으로 정했습니다.' } : v && v.k > 1 ? { show: `AI 위원 ${native(v.n)} 명이 ${native(v.k)} 곳을 대서, 규정 심사로 정했습니다.`, say: `에이아이 위원 ${native(v.n)} 명이 ${native(v.k)} 곳을 대서, 규정 심사로 정했습니다.` } : { show: `AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나왔고 규정 심사도 통과했습니다.`, say: `에이아이 답변 ${native(n.q.asked)} 개 가운데 ${native(n.it.hits)} 개에 나왔고, 규정 심사도 통과했습니다.` });
  if (n.next) L.push(n.next.off ? { show: '다음 날은 쉬는 날이라 2차를 허가합니다. 가실 분만 가십시오.', say: '다음 날은 쉬는 날이라 이차를 허가합니다. 가실 분만 가십시오.' } : { show: '다음 날은 출근하는 날이라 2차는 없습니다.', say: '다음 날은 출근하는 날이라 이차는 없습니다.' });
  L.push({ show: '총무는 이 결정에 관여하지 않았습니다.' });
  L.push({ show: '이의 신청은 두 번까지 받습니다. 세 번째로 신청하신 분은 다음 총무가 됩니다.' });
  L.push({ show: '이상입니다.' });
  return L;
}

function chime(ctx, notes) {
  const t0 = ctx.currentTime + 0.05;
  notes.forEach((f, i) => {
    for (const [mul, g] of [[1, 0.2], [2, 0.07], [3.01, 0.03]]) {
      const o = ctx.createOscillator(), a = ctx.createGain(), t = t0 + i * 0.46;
      o.frequency.value = f * mul; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.015); a.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + 1.6);
    }
  });
  return notes.length * 460 + 700;
}
const UP = [392, 523.25, 659.25, 783.99], DOWN = [...UP].reverse();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// 방송을 시작한다. onLine(줄, 차례)마다 화면을 바꾸면 된다. 돌려주는 stop()으로 멈춘다.
export function play(lines, { onLine, onEnd }) {
  let on = true;
  const S = globalThis.speechSynthesis, U = globalThis.SpeechSynthesisUtterance;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  const ctx = AC ? new AC() : null;
  ctx?.resume?.();
  const shut = () => { if (ctx && ctx.state !== 'closed') ctx.close(); };
  // 아이폰은 손가락이 닿은 순간에 한 번 말하게 해야 그다음 말이 나온다
  if (S && U) { S.cancel(); const u = new U(' '); u.volume = 0; S.speak(u); }
  const voice = () => (S?.getVoices?.() || []).filter((v) => /^ko/i.test(v.lang)).sort((a, b) => b.localService - a.localService)[0];
  const read = (text) => new Promise((done) => {
    const v = voice(), floor = wait(700 + text.length * 95);
    if (!v) { wait(900 + text.length * 120).then(done); return; }
    const u = new U(text); u.lang = 'ko-KR'; u.voice = v; u.rate = 0.95; u.pitch = 0.9;
    let over = false; const end = () => { if (!over) { over = true; floor.then(done); } };
    u.onend = end; u.onerror = end; setTimeout(end, 3000 + text.length * 260); // 끝났다는 신호가 안 오는 기기가 있다
    S.speak(u);
  });
  (async () => {
    onLine({ show: '딩동댕동' }, -1);
    await wait(ctx ? chime(ctx, UP) : 900);
    for (let i = 0; i < lines.length && on; i++) { onLine(lines[i], i); await read(lines[i].say || lines[i].show); if (on) await wait(180); }
    if (on && ctx) await wait(chime(ctx, DOWN));
    if (on) { on = false; onEnd?.(); }
    shut();
  })();
  return () => { if (!on) return; on = false; S?.cancel?.(); shut(); };
}

// 세 번째로 이의를 신청한 분을 발표하는 원고
export const letterScript = (who) => {
  const name = who || '세 번째 신청인';
  return [{ show: '아, 아. 인사 발령을 알려 드립니다.' }, { show: name, say: `${name}. ${name} 님.`, big: true, sub: '다음 회식 총무' }, { show: '회식 장소에 세 번째로 이의를 신청하셨습니다.' }, { show: '규정 제6조에 따라 다음 회식 총무로 임명합니다.', say: '규정 제육조에 따라, 다음 회식 총무로 임명합니다.' }, { show: '축하드립니다. 박수.' }, { show: '이상입니다.' }];
};
