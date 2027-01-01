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
  await report(page, path, width);
  // 전화 화면도 같은 자로 잰다. 번호판과 끊기 단추가 한 화면에 들어와야 한다
  if (path === '/r/seoul-gangnam/') {
    await page.click('#ring'); await report(page, '전화: 기다리는 화면', width);
    await page.click('#tnow'); await report(page, '전화: 울리는 화면', width);
    await page.click('#tyes'); await report(page, '전화: 통화 화면', width);
  }
  // 세 번째 이의로 나오는 임명장과 인수인계서
  if (path.endsWith('/korean/')) { for (const why of ['far', 'full', 'again']) await page.click(`[data-why=${why}]`); await page.waitForTimeout(500); /* 도장이 크게 나타났다가 줄어드는 사이를 재지 않게 */ await report(page, '임명장과 인수인계서', width); }
  await page.close();
}
async function report(page, name, width) {
  const r = await page.evaluate((width) => {
    const call = document.querySelector('dialog[open]'), root = call || document.body;
    const seen = (e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 1 && b.height > 1 && s.visibility !== 'hidden' && !e.closest('details:not([open]) > :not(summary)'); };
    const texts = [...root.querySelectorAll('*')].filter((e) => seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && !/^(SCRIPT|STYLE|OPTION|OPTGROUP)$/.test(e.tagName));
    // 글 속에 섞인 링크는 줄 높이를 따르므로 단추와 칸만 잰다
    const taps = [...root.querySelectorAll('button,select,input,.do a,.open a,.boxes,summary')].filter(seen);
    // 휴대폰은 넘치는 만큼 화면을 줄여 보여 주므로 innerWidth가 아니라 처음 너비와 견준다. 종이 밖으로 나간 칸도 넘침으로 센다
    const out = Math.max(0, ...[...document.querySelectorAll('.paper')].filter(seen).flatMap((p) => [...p.querySelectorAll('*')].filter(seen).map((e) => Math.ceil(e.getBoundingClientRect().right - p.getBoundingClientRect().right))));
    return { over: Math.max(document.scrollingElement.scrollWidth - width, out, call ? Math.max(call.scrollWidth - call.clientWidth, call.scrollHeight - call.clientHeight) : 0), font: Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize))), tap: taps.length ? Math.floor(Math.min(...taps.map((e) => e.getBoundingClientRect().height))) : null };
  }, width);
  const ok = r.over <= 0 && r.font >= 13 && (r.tap ?? 44) >= 44; if (!ok) bad++;
  console.log(`${ok ? '통과' : '걸림'} ${String(width).padStart(3)}px ${name.padEnd(28)} 넘침 ${Math.max(0, r.over)}px, 가장 작은 글자 ${r.font}px, 가장 낮은 단추 ${r.tap ?? '-'}px`);
}
await browser.close();
process.exitCode = bad ? 1 : 0;
