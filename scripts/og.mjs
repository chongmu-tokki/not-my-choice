// dist/og.json 을 읽어 페이지마다 공유 그림(1200×630)을 만든다. 나눔명조와 나눔손글씨 펜이 깔려 있어야 한다.
import { mkdir, readFile, rm } from 'node:fs/promises';
import sharp from 'sharp';

const OUT = process.env.OUT_DIR || 'dist';
const list = JSON.parse(await readFile(`${OUT}/og.json`, 'utf8'));
await mkdir(`${OUT}/og`, { recursive: true });
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const M = 'font-family="NanumMyeongjo,Nanum Myeongjo" font-weight="800"';

const rabbit = await sharp('assets/rabbit.png').resize({ height: 500 }).toBuffer();
const base = await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#1d3d33' } }).composite([
  { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<g transform="rotate(-1.6 200 70)"><rect x="60" y="32" width="452" height="66" fill="#000" opacity=".22" transform="translate(0 4)"/><rect x="60" y="32" width="452" height="66" fill="#ffe58a"/><text x="82" y="78" font-family="Nanum Pen Script,Nanum Pen,NanumPen" font-size="40" fill="#2f4fa8">회식 장소, 알아서 잡아 봐~ (팀장)</text></g>
<rect x="60" y="150" width="760" height="430" fill="#000" opacity=".2" transform="translate(0 9)"/><rect x="60" y="150" width="760" height="430" fill="#fdfcf8"/>
<rect x="100" y="238" width="680" height="3" fill="#1b1b1a"/><rect x="100" y="522" width="680" height="2" fill="#1b1b1a"/>
<text x="440" y="212" ${M} font-size="30" fill="#1b1b1a" text-anchor="middle">우리 팀 회식장소결정위원회</text></svg>`) },
  { input: rabbit, left: 860, top: 104 }
]).png().toBuffer();

const card = (p) => {
  const title = `${p.where}${p.kind ? ' ' + p.kind : ''} 회식 장소`;
  const size = Math.min(76, Math.floor(660 / [...title].reduce((w, c) => w + (c === ' ' ? 0.3 : 0.96), 0)));
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<text x="100" y="342" ${M} font-size="${size}" fill="#1b1b1a" letter-spacing="-1">${esc(title)}</text>
<text x="100" y="436" ${M} font-size="76" fill="#1b1b1a" letter-spacing="-1">결정 통지서</text>
<g transform="translate(662 420) rotate(-6)" fill="#c8281e"><rect x="-70" y="-70" width="140" height="140" fill="none" stroke="#c8281e" stroke-width="7"/>
<g ${M} font-size="32" text-anchor="middle"><text y="-27">제가</text><text y="12">고른거</text><text y="51">아닙니다</text></g></g>
<text x="100" y="560" ${M} font-size="23" fill="#5b574f">측정 ${esc(p.week)} · 출처: GenRank.com</text></svg>`);
};
for (let i = 0; i < list.length; i += 8) {
  await Promise.all(list.slice(i, i + 8).map((p) => sharp(base).composite([{ input: card(p) }]).jpeg({ quality: 84, mozjpeg: true }).toFile(`${OUT}/og/${p.file}.jpg`)));
}
await rm(`${OUT}/og.json`);
console.log(`공유 그림 ${list.length}장`);
