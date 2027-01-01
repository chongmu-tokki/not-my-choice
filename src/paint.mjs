// 통지서와 임명장을 1080×1350 그림으로 그린다. 단톡방에서 글보다 그림이 먼저 보이기 때문이다.
import { appeals, boss, FREE, nextUp, PRICE, terms, weekLabel, where, won } from './notice.mjs';

const W = 1080, H = 1350, INK = '#1b1b1a', SEAL = '#c8281e', SOFT = '#5b574f', PEN = '#2f4fa8';
const FACE = '"Nanum Myeongjo","AppleMyungjo","Batang",serif', HAND = '"Nanum Pen Script","Nanum Pen",cursive';

// 웹 글꼴은 화면에 나온 글자만 내려받는다. 접힌 별첨에 있던 글자도 그림에 쓰므로, 한 번 그려 보고 모자란 글자를 받은 뒤에 다시 그린다.
export async function picture(make) {
  const { words } = make(), late = new Promise((r) => setTimeout(r, 4000));
  await Promise.race([late, Promise.allSettled([`400 30px ${FACE}`, `800 30px ${FACE}`, `400 30px ${HAND}`].map((f) => document.fonts.load(f, words)))]);
  return make();
}

function sheet() {
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H, words: '' }), x = c.getContext('2d');
  const font = (size, bold) => { x.font = `${bold ? 800 : 400} ${size}px ${FACE}`; };
  const put = (s, X, Y, size, { bold = false, align = 'left', color = INK } = {}) => { c.words += s; font(size, bold); x.textAlign = align; x.fillStyle = color; x.fillText(s, X, Y); };
  const wrap = (s, size, max) => { font(size); const out = []; let l = ''; for (const w of s.split(' ')) { if (l && x.measureText(`${l} ${w}`).width > max) { out.push(l); l = w; } else l = l ? `${l} ${w}` : w; } return [...out, l]; };
  const fit = (s, size, max) => { for (; size > 34; size -= 4) { font(size, true); if (x.measureText(s).width <= max) break; } return size; };
  const rule = (Y, t) => { x.fillStyle = INK; x.fillRect(80, Y, W - 160, t); };
  const sign = (Y) => {
    put('회식장소결정위원회', W / 2 - 30, Y + 18, 40, { bold: true, align: 'center' });
    x.save(); x.translate(W / 2 + 208, Y); x.rotate(-0.07); x.globalCompositeOperation = 'multiply'; x.strokeStyle = SEAL; x.lineWidth = 7; x.strokeRect(-62, -62, 124, 124);
    ['제가', '고른거', '아닙니다'].forEach((s, i) => put(s, 0, -22 + i * 36, 29, { bold: true, align: 'center', color: SEAL })); x.restore();
  };
  // 오른쪽 위의 이의 신청란. 이름이 적힌 칸은 펜 글씨, 빈 세 번째 칸에는 ‘다음 총무’
  const boxes = (by, Y) => {
    const w = 104, h = 132, X = W - 80 - 3 * w; x.lineWidth = 3; x.strokeStyle = INK; x.strokeRect(X - 44, Y, 44, h);
    ['이', '의'].forEach((s, i) => put(s, X - 22, Y + 60 + i * 30, 24, { align: 'center' }));
    for (let i = 0; i < 3; i++) {
      const L = X + i * w, M = L + w / 2; if (i === 2) { x.fillStyle = '#fbe9e5'; x.fillRect(L, Y, w, h); }
      x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(L, Y, w, h); x.lineWidth = 1.5; x.beginPath(); x.moveTo(L, Y + 34); x.lineTo(L + w, Y + 34); x.stroke(); put(String(i + 1), M, Y + 26, 24, { align: 'center' });
      if (by[i]) { c.words += by[i]; const two = by[i].split(' ').slice(0, 2); x.fillStyle = PEN; x.textAlign = 'center'; two.forEach((s, k) => { let z = 48; do x.font = `400 ${z}px ${HAND}`; while (x.measureText(s).width > w - 8 && (z -= 4) > 20); x.fillText(s, M, Y + (two.length === 1 ? 96 : 78 + k * 42)); }); } else if (i === 2) ['다음', '총무'].forEach((s, k) => put(s, M, Y + 74 + k * 40, 34, { bold: true, align: 'center', color: SEAL }));
    }
  };
  x.fillStyle = '#1d3d33'; x.fillRect(0, 0, W, H); x.fillStyle = '#fdfcf8'; x.fillRect(36, 36, W - 72, H - 72);
  return { c, put, wrap, fit, rule, sign, boxes };
}

export function paintNotice(n, week) {
  const { c, put, wrap, fit, rule, sign, boxes } = sheet(), by = appeals(n.opt).slice(0, n.step);
  put('우리 팀', 80, 126, 40, { bold: true }); put('회식장소 결정위원회', 80, 182, 40, { bold: true }); boxes(by.map((a) => a.who), 76);
  put('수신   우리 팀 전원', 80, 266, 32); put(`제목   회식 장소 ${n.step ? `재결정(${n.step + 1}차)` : '결정'} 통지`, 80, 314, 32, { bold: true }); rule(340, 4);
  let Y = 440;
  put(n.it.name, 80, Y, fit(n.it.name, 84, W - 170), { bold: true }); Y += 52; put(`${where(n.region)} · ${n.kind} · AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나온 곳`, 80, Y, 30, { color: SOFT }); Y += 62;
  for (const [k, v] of [['일시', n.when], ['인원', n.people && `${n.people}명`], ['예산', n.cap && `한 사람 ${won(n.cap)}원까지`]]) if (v) { put(k, 80, Y, 31); put(v, 180, Y, 31, { bold: true }); Y += 48; }
  if (n.fare) for (const l of wrap(`${n.fare.basis}. ${n.fare.says}`, 25, W - 260)) { put(l, 180, Y - 6, 25, { color: SOFT }); Y += 36; }
  Y += 20;
  const out = n.log.filter((r) => r.state === '탈락'), body = [];
  if (out.length) body.push(n.step ? `심사: ${out.length}곳 탈락` : `심사: ${out[0].name} 탈락 (${out[0].text})${out.length > 1 ? `. 그 밖에 ${out.length - 1}곳 탈락` : ''}`);
  for (const a of by) body.push(`이의 신청: ${a.who}, ${a.why}. 받아들임`);
  if (n.next) body.push(n.next.off ? `2차: 허가. ${n.next.label}은 쉬는 날(${n.next.why})` : `2차: 허가하지 않음. ${n.next.label}은 출근하는 날`);
  for (const s of body) { const L = wrap(s, 28, W - 160); if (Y + L.length * 42 > 1070) break; for (const l of L) { put(l, 80, Y, 28); Y += 42; } Y += 10; }
  put('총무는 이 결정에 관여하지 않았습니다.  끝.', 80, Math.min(Y + 14, 1098), 32, { bold: true });
  if (Y < 1010) put(PRICE[n.step], 80, Y + 66, 28, { color: SEAL });
  sign(1176); rule(1250, 3); put(`측정 ${weekLabel(week)} · 출처: GenRank.com`, 80, 1290, 24);
  return c;
}

// 임명장 아래에 인수인계서를 이어 그린다. 그림 한 장만 보내도 새 총무가 무엇을 이어받는지 보인다
export function paintLetter(n) {
  const { c, put, wrap, fit, rule, sign, boxes } = sheet(), who = boss(n), [next] = nextUp(n, 1);
  put('임 명 장', 80, 176, 82, { bold: true }); boxes([...appeals(n.opt).map((a) => a.who), who], 76); rule(250, 4);
  put('성명', 80, 340, 34); put(who, 200, 344, fit(who, 62, W - 290), { bold: true }); put('직책', 80, 422, 34); put('다음 회식 총무', 200, 424, 46, { bold: true });
  let Y = 502; for (const l of wrap(`위 사람은 ${n.region.name} 회식 장소에 세 번째로 이의를 신청하였으므로 규정 제6조에 따라 다음 회식 총무로 임명합니다.`, 34, W - 160)) { put(l, 80, Y, 34); Y += 52; }
  sign(674); rule(760, 4);
  put('총무 인수인계서', 80, 834, 46, { bold: true }); Y = 902;
  for (const [k, v] of [['이번', `${n.it.name}. 세 번째 이의로는 장소가 바뀌지 않습니다.`], ['조건', terms(n)], ...(next ? [['다음', `${next.name}부터 심사합니다.`]] : []), ['물품', `계산대 옆자리, 영수증 봉투${n.people > 2 ? `, “저는 아무거나요”라는 답 ${n.people - 1}개` : ''}`]]) { put(k, 80, Y, 30); for (const l of wrap(v, 30, W - 260)) { put(l, 180, Y, 30); Y += 44; } Y += 12; }
  Y = Math.min(Y + 22, 1200); for (const l of wrap(FREE, 32, W - 160).slice(0, 2)) { put(l, 80, Y, 32, { bold: true }); Y += 46; }
  rule(1262, 3); put('제가 고른 거 아닙니다', W / 2, 1298, 24, { align: 'center' });
  return c;
}
