// 통지서를 휴대폰 일정으로 옮기는 .ics 파일
import { PRICE, weekLabel, where } from './notice.mjs';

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

// 매주 월요일 달력에 새 통지서가 들어오는 구독 파일. 동네마다 하나씩 만들고, 새 주를 받을 때마다 다시 만든다.
// 휴대폰 달력이 이 주소를 스스로 다시 읽으므로 알림이나 회원 가입이 필요 없다. seen은 [{ week, n }], 새 주가 앞이다.
const allDay = (d) => `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}`;
export function feed(region, seen, site, now = new Date()) {
  const url = `${site}/r/${region.slug}/`, name = `${region.name} 회식 장소(제가 고른 거 아닙니다)`;
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//chongmu-tokki//not-my-choice//KO', 'METHOD:PUBLISH', `X-WR-CALNAME:${text(name)}`, `NAME:${text(name)}`, 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D'];
  for (const { week, n } of seen) {
    const day = (k) => allDay(new Date(Date.parse(`${week}T00:00:00Z`) + k * 864e5)); // 측정은 일요일에 하고 통지서는 월요일 아침에 나온다
    L.push('BEGIN:VEVENT', `UID:${week}-${region.slug}@not-my-choice`, `DTSTAMP:${stamp(now)}`, `DTSTART;VALUE=DATE:${day(1)}`, `DTEND;VALUE=DATE:${day(2)}`, 'TRANSP:TRANSPARENT',
      `SUMMARY:${text(`이번 주 ${region.name} 회식 장소: ${n.it.name}`)}`, `DESCRIPTION:${text(`AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나온 곳입니다 (GenRank.com, ${weekLabel(week)}).${n.moved ? ` 지난주에는 ${n.moved.name}.` : ''}\n제가 고른 거 아닙니다. ${PRICE[0]}\n${url}`)}`, `URL:${url}`, 'END:VEVENT');
  }
  return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
// 구독 주소. 아이폰과 맥은 webcal을 누르면 달력이 열린다. 구글 캘린더는 휴대폰 앱에서 새 달력을 구독할 수 없어서 컴퓨터에서 받는다.
export const feedUrl = (site, slug) => `${site}/r/${slug}/calendar.ics`;
export function feedHtml(region, site) {
  const at = feedUrl(site, region.slug).replace(/^https?:/, 'webcal:');
  return `매주 월요일, 새 통지서를 달력으로 받기: <a href="${at}">아이폰·맥 달력</a> <a href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(at)}" target="_blank" rel="noopener">구글 캘린더(컴퓨터에서)</a>`;
}
