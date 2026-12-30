// 통지서와 임명장을 1080×1350 그림으로 그린다. 단톡방에서 글보다 그림이 먼저 보이기 때문이다.
import { appeals, weekLabel, where, won } from './notice.mjs';

const W = 1080, H = 1350, INK = '#1b1b1a', SEAL = '#c8281e', SOFT = '#5b574f';
const FACE = '"Nanum Myeongjo","AppleMyungjo","Batang",serif';

function sheet() {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
  const font = (size, bold) => { x.font = `${bold ? 800 : 400} ${size}px ${FACE}`; };
  const put = (s, X, Y, size, { bold = false, align = 'left', color = INK } = {}) => { font(size, bold); x.textAlign = align; x.fillStyle = color; x.fillText(s, X, Y); };
  const wrap = (s, size, max) => { font(size); const out = []; let l = ''; for (const w of s.split(' ')) { if (l && x.measureText(`${l} ${w}`).width > max) { out.push(l); l = w; } else l = l ? `${l} ${w}` : w; } return [...out, l]; };
  const fit = (s, size, max) => { for (; size > 34; size -= 4) { font(size, true); if (x.measureText(s).width <= max) break; } return size; };
  const rule = (Y, t) => { x.fillStyle = INK; x.fillRect(80, Y, W - 160, t); };
  const sign = (Y) => {
    put('회식장소결정위원회', W / 2 - 30, Y + 18, 40, { bold: true, align: 'center' });
    x.save(); x.translate(W / 2 + 208, Y); x.rotate(-0.07); x.globalCompositeOperation = 'multiply'; x.strokeStyle = SEAL; x.lineWidth = 7; x.strokeRect(-62, -62, 124, 124);
    ['제가', '고른거', '아닙니다'].forEach((s, i) => put(s, 0, -22 + i * 36, 29, { bold: true, align: 'center', color: SEAL })); x.restore();
  };
  x.fillStyle = '#1d3d33'; x.fillRect(0, 0, W, H); x.fillStyle = '#fdfcf8'; x.fillRect(36, 36, W - 72, H - 72);
  return { c, x, put, wrap, fit, rule, sign };
}

export function paintNotice(n, week) {
  const { c, put, wrap, fit, rule, sign } = sheet();
  put('우리 팀 회식장소결정위원회', W / 2, 130, 42, { bold: true, align: 'center' });
  put('수신   우리 팀 전원', 80, 214, 32); put(`제목   회식 장소 ${n.step ? `재결정(${n.step + 1}차)` : '결정'} 통지`, 80, 264, 32, { bold: true }); rule(290, 4);
  let Y = 350; put('규정에 따라 회식 장소를 아래와 같이 정하였기에 통지합니다.', 80, Y, 31); Y += 106;
  put(n.it.name, 80, Y, fit(n.it.name, 84, W - 170), { bold: true }); Y += 52; put(`${where(n.region)} · ${n.kind}`, 80, Y, 30, { color: SOFT }); Y += 58;
  for (const [k, v] of [['일시', n.when], ['인원', n.people && `${n.people}명`], ['예산', n.cap && `한 사람 ${won(n.cap)}원까지`]]) if (v) { put(k, 80, Y, 31); put(v, 180, Y, 31, { bold: true }); Y += 48; }
  if (n.fare) for (const l of wrap(`${n.fare.basis}. ${n.fare.says}`, 25, W - 260)) { put(l, 180, Y - 6, 25, { color: SOFT }); Y += 36; }
  Y += 20;
  const out = n.log.filter((r) => r.state === '탈락'), body = [`이유: AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 이름이 나옴`];
  if (out.length) body.push(n.step ? `심사: ${out.length}곳 탈락` : `심사: ${out[0].name} 탈락 (${out[0].text})${out.length > 1 ? `. 그 밖에 ${out.length - 1}곳 탈락` : ''}`);
  for (const a of appeals(n.opt).slice(0, n.step)) body.push(`이의 신청: ${a.who}, ${a.why}. 받아들임`);
  if (n.next) body.push(n.next.off ? `2차: 허가. ${n.next.label}은 쉬는 날(${n.next.why})` : `2차: 허가하지 않음. ${n.next.label}은 출근하는 날`);
  for (const s of body) { const L = wrap(s, 28, W - 160); if (Y + L.length * 42 > 1070) break; for (const l of L) { put(l, 80, Y, 28); Y += 42; } Y += 10; }
  put('총무는 이 결정에 관여하지 않았습니다.  끝.', 80, Math.min(Y + 14, 1098), 32, { bold: true });
  sign(1176); rule(1250, 3); put(`측정 ${weekLabel(week)} · 출처: GenRank.com`, 80, 1290, 24);
  return c;
}

export function paintLetter(who, region) {
  const { c, put, wrap, fit, rule, sign } = sheet(), name = who || '세 번째 신청인';
  put('임  명  장', W / 2, 250, 92, { bold: true, align: 'center' }); rule(320, 4);
  put('성명', 80, 420, 36); put(name, 210, 424, fit(name, 64, W - 300), { bold: true });
  put('직책', 80, 510, 36); put('다음 회식 총무', 210, 512, 48, { bold: true });
  let Y = 640;
  for (const s of [`위 사람은 ${region.name} 회식 장소에 세 번째로 이의를 신청하였으므로 회식장소 선정 규정 제6조에 따라 다음 회식 총무로 임명합니다.`, '다음 장소는 직접 고르시기 바랍니다. 거절은 이의 신청으로 보지 않습니다.']) { for (const l of wrap(s, 38, W - 160)) { put(l, 80, Y, 38); Y += 60; } Y += 22; }
  sign(1130); rule(1250, 3); put('제가 고른 거 아닙니다', W / 2, 1290, 24, { align: 'center' });
  return c;
}
