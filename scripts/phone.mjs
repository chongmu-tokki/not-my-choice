// 휴대폰 다섯 가지 너비에서 주요 페이지를 열어 옆으로 넘치는지, 글자와 누르는 자리가 작지 않은지 잰다.
// 돌리기: npm run build && npm start 를 켠 채로  npx -y -p playwright node scripts/phone.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const SITE = (process.env.SITE_URL || 'http://localhost:8080').replace(/\/$/, '');
const PAGES = ['/', '/r/seoul-gangnam/', '/r/seoul-gangnam/korean/', '/report/', '/rule/'], WIDTHS = [320, 360, 390, 412, 430];
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
let bad = 0;
for (const path of PAGES) for (const width of WIDTHS) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, locale: 'ko-KR', isMobile: true, hasTouch: true });
  await page.goto(SITE + path, { waitUntil: 'networkidle' });
  const r = await page.evaluate(() => {
    const seen = (e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 1 && b.height > 1 && s.visibility !== 'hidden' && !e.closest('details:not([open]) > :not(summary)'); };
    const texts = [...document.querySelectorAll('body *')].filter((e) => seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !/^(SCRIPT|STYLE|OPTION|OPTGROUP)$/.test(e.tagName));
    // 글 속에 섞인 링크는 줄 높이를 따르므로 단추와 칸만 잰다
    const taps = [...document.querySelectorAll('button,select,input,.do a,summary')].filter(seen);
    return { over: document.scrollingElement.scrollWidth - innerWidth, font: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))), tap: taps.length ? Math.floor(Math.min(...taps.map((e) => e.getBoundingClientRect().height))) : null };
  });
  const ok = r.over <= 0 && r.font >= 13 && (r.tap ?? 44) >= 44; if (!ok) bad++;
  console.log(`${ok ? '통과' : '걸림'} ${String(width).padStart(3)}px ${path.padEnd(28)} 옆으로 넘침 ${Math.max(0, r.over)}px, 가장 작은 글자 ${r.font}px, 가장 낮은 단추 ${r.tap ?? '-'}px`);
  await page.close();
}
await browser.close();
process.exitCode = bad ? 1 : 0;
