// 통지서를 휴대폰 일정으로 옮기는 .ics 파일
import { weekLabel, where } from './notice.mjs';

const two = (v) => String(v).padStart(2, '0');
const stamp = (d) => `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}T${two(d.getUTCHours())}${two(d.getUTCMinutes())}00Z`;
const text = (s) => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
// 한 줄은 75바이트까지. 한글 한 글자는 3바이트로 센다.
const fold = (l) => { const out = []; let s = '', b = 0; for (const c of l) { const w = new TextEncoder().encode(c).length; if (b + w > 73) { out.push(s); s = ' '; b = 1; } s += c; b += w; } return [...out, s].join('\r\n'); };

export function ics(n, url, now = new Date()) {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(n.opt.when || '');
  if (n.empty || !m) return '';
  const start = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5])); // 적힌 시각은 한국 시간이다
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//chongmu-tokki//not-my-choice//KO', 'BEGIN:VEVENT',
    `UID:${stamp(start)}-${n.tag}@not-my-choice`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(+start + 2 * 36e5))}`,
    `SUMMARY:${text(`회식: ${n.it.name}`)}`, `LOCATION:${text(`${n.it.name}, ${where(n.region)}`)}`,
    `DESCRIPTION:${text(`AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나온 곳입니다 (GenRank.com, ${weekLabel(n.region.week)}).\n제가 고른 거 아닙니다.\n${url}`)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT1H', 'DESCRIPTION:한 시간 뒤 회식입니다. 제가 고른 거 아닙니다.', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return lines.map(fold).join('\r\n') + '\r\n';
}
