// 소리와 목소리. 음원 파일은 쓰지 않는다. 종소리와 번호 누르는 소리는 그 자리에서 만들고,
// 말은 기기에 든 한국어 목소리가 읽는다. 목소리가 없는 기기에서는 글자만 차례로 넘어간다.
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const ROWS = [697, 770, 852, 941], COLS = [1209, 1336, 1477], PAD = ['123', '456', '789', '*0#'];
// 전화기 번호마다 정해진 두 소리(DTMF)
export function dtmf(key) { const r = PAD.findIndex((s) => s.includes(key)); return r < 0 ? null : [ROWS[r], COLS[PAD[r].indexOf(key)]]; }

// 브라우저는 손가락이 닿은 순간에만 소리를 열어 준다. 그래서 단추를 누르면 바로 speaker()를 부른다.
export function speaker({ rate = 0.95, pitch = 0.9 } = {}) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext, ctx = AC ? new AC() : null;
  const S = globalThis.speechSynthesis, U = globalThis.SpeechSynthesisUtterance;
  let turn = 0, drop = null, live = [];
  ctx?.resume?.();
  // 아이폰은 손가락이 닿은 순간에 한 번 말하게 해야 그다음 말이 나온다
  if (S && U) { S.cancel(); const u = new U(' '); u.volume = 0; S.speak(u); }

  function tone(f, at, len, gain, soft = 0.012) {
    if (!ctx) return;
    const o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime + 0.03 + at;
    o.frequency.value = f; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(gain, t + soft);
    a.gain.setValueAtTime(gain, t + Math.max(soft, len - 0.03)); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05); live.push(o);
  }
  // 때린 소리. 닿자마자 잦아든다
  function strike(f, at, gain, tail) {
    if (!ctx) return;
    const o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime + 0.05 + at;
    o.frequency.value = f; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(gain, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + tail);
    o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + tail + 0.1); live.push(o);
  }
  const mute = () => { for (const o of live) { try { o.stop(); } catch { /* 이미 끝난 소리 */ } } live = []; };

  // 딩동댕동. 걸리는 시간을 돌려준다
  function chime(notes) { notes.forEach((f, i) => { for (const [mul, g] of [[1, 0.2], [2, 0.07], [3.01, 0.03]]) strike(f * mul, i * 0.46, g, 1.5); }); return ctx ? notes.length * 460 + 700 : 900; }
  // 따르릉. 종 두 개를 번갈아 때린다
  function bell(sec = 1.5) { for (let i = 0; i < sec * 22; i++) for (const [mul, g] of [[1, 0.13], [2.76, 0.045]]) strike((i % 2 ? 1180 : 1460) * mul, i / 22, g, 0.2); return sec * 1000; }
  function key(k) { const f = dtmf(k); if (f) for (const x of f) tone(x, 0, 0.16, 0.09); }
  // 상대방 전화가 울리는 소리
  function ringback(times = 2) { for (let i = 0; i < times; i++) for (const f of [440, 480]) tone(f, i * 2.2, 1, 0.07); return times * 2200; }

  const voice = () => (S?.getVoices?.() || []).filter((v) => /^ko/i.test(v.lang)).sort((a, b) => b.localService - a.localService)[0];
  const read = (text) => new Promise((done) => {
    drop = done;
    const v = voice(), floor = wait(700 + text.length * 95);
    if (!v) { wait(900 + text.length * 120).then(done); return; }
    const u = new U(text); u.lang = 'ko-KR'; u.voice = v; u.rate = rate; u.pitch = pitch;
    let over = false; const end = () => { if (!over) { over = true; floor.then(done); } };
    u.onend = end; u.onerror = end; setTimeout(end, 3000 + text.length * 260); // 끝났다는 신호가 안 오는 기기가 있다
    S.speak(u);
  });

  return {
    chime, bell, key, ringback, mute,
    // 원고를 차례로 읽는다. 끝까지 읽었으면 true, 중간에 hush()로 끊겼으면 false
    async say(lines, onLine) {
      const mine = ++turn;
      for (let i = 0; i < lines.length; i++) {
        onLine(lines[i], i);
        if (lines[i].dial) await Promise.race([wait(ringback(lines[i].dial)), new Promise((r) => { drop = r; })]);
        else await read(lines[i].say || lines[i].show);
        if (mine !== turn) return false;
        await wait(180);
        if (mine !== turn) return false;
      }
      return true;
    },
    hush() { turn++; S?.cancel?.(); mute(); drop?.(); drop = null; },
    close() { turn++; S?.cancel?.(); drop?.(); drop = null; if (ctx && ctx.state !== 'closed') ctx.close(); }
  };
}
