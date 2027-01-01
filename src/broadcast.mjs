// 총무 대신 휴대폰이 사내 방송으로 발표한다. 소리는 voice.mjs가 낸다.
import { FREE, PRICE, where, won } from './notice.mjs';
import { speaker, wait } from './voice.mjs';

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

// 읽을 때는 괄호 속 지점 이름을 뺀다
export const callName = (n) => n.it.name.replace(/\s*\([^)]*\)/g, '');

// 방송 원고. show는 화면에 크게 뜨는 글, say는 읽는 말이다.
export function script(n, team = '우리 팀') {
  if (n.empty) return [];
  const name = callName(n), at = spokenTime(n.opt.when);
  const L = [{ show: '아, 아. 알려 드립니다.' }];
  L.push({ show: `${team} 회식 장소가 ${n.step ? '다시 ' : ''}정해졌습니다.` });
  if (at) L.push({ show: at });
  L.push({ show: `장소는`, say: '장소는.' }, { show: name, say: `${name}. ${name}입니다.`, big: true, sub: where(n.region) });
  L.push({ show: `AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나왔고 규정 심사도 통과했습니다.`, say: `에이아이 답변 ${native(n.q.asked)} 개 가운데 ${native(n.it.hits)} 개에 나왔고, 규정 심사도 통과했습니다.` });
  if (n.fare) L.push({ show: `예산은 한 사람 ${won(n.cap)}원까지입니다. ${n.fare.short}.` });
  if (n.next) L.push(n.next.off ? { show: '다음 날은 쉬는 날이라 2차를 허가합니다. 가실 분만 가십시오.', say: '다음 날은 쉬는 날이라 이차를 허가합니다. 가실 분만 가십시오.' } : { show: '다음 날은 출근하는 날이라 2차는 없습니다.', say: '다음 날은 출근하는 날이라 이차는 없습니다.' });
  L.push({ show: '총무는 이 결정에 관여하지 않았습니다.' });
  L.push({ show: PRICE[n.step] });
  L.push({ show: '이상입니다.' });
  if (n.none) L[L.findIndex((x) => /심사도/.test(x.show))] = { show: `모두 심사에서 탈락하여 가장 많이 나온 곳으로 정했습니다.` };
  return L;
}

const UP = [392, 523.25, 659.25, 783.99], DOWN = [...UP].reverse();

// 방송을 시작한다. onLine(줄)마다 화면을 바꾸면 된다. 돌려주는 stop()으로 멈춘다.
export function play(lines, { onLine, onEnd }) {
  let on = true; const s = speaker();
  (async () => {
    onLine({ show: '딩동댕동' });
    await wait(s.chime(UP));
    if (on && await s.say(lines, onLine)) { await wait(s.chime(DOWN)); if (on) { on = false; onEnd?.(); } }
    s.close();
  })();
  return () => { if (on) { on = false; s.close(); } };
}

// 세 번째로 이의를 신청한 분을 발표하는 원고
export const letterScript = (who, n) => {
  const name = who || '세 번째 신청인';
  return [{ show: '아, 아. 인사 발령을 알려 드립니다.' }, { show: name, say: `${name}. ${name} 님.`, big: true, sub: '다음 회식 총무' }, { show: '회식 장소에 세 번째로 이의를 신청하셨습니다.' }, { show: '규정 제6조에 따라 다음 회식 총무로 임명합니다.', say: '규정 제육조에 따라, 다음 회식 총무로 임명합니다.' }, { show: `이번 회식은 ${callName(n)}에서 그대로 합니다.` }, { show: FREE }, { show: '축하드립니다. 박수.' }, { show: '이상입니다.' }];
};
