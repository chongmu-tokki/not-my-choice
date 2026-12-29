// 열쇠 없이 화면을 만들어 볼 때 쓰는 가짜 자료. 식당 이름은 모두 지어낸 것이고 배포에는 쓰지 않는다.
import { mkdir, writeFile } from 'node:fs/promises';
const out = process.argv[2] || 'sample';
await mkdir(`${out}/regions`, { recursive: true });
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const R = [['seoul-gangnam', '강남', '서울'], ['seoul-seongsu', '성수', '서울'], ['seoul-euljiro', '을지로', '서울'], ['seoul-mapo', '마포', '서울'], ['busan-seomyeon', '서면', '부산'], ['gyeonggi-bundang', '분당', '경기'], ['jeju', '제주', '제주']];
const K = { any: ['', ['견본네', '예시집', '가나다식당']], korean: ['한식', ['견본솥밥', '예시네 갈비', '가나다 순댓국', '보기 한정식']], chinese: ['중식', ['견본반점', '예시루', '표본 양꼬치']], japanese: ['일식', ['견본 이자카야', '예시스시', '보기 돈카츠']], western: ['양식', ['견본 비스트로', '예시 파스타', '표본 스테이크']] };
const ALSO = ['date', 'dining-best-family-gathering', 'dining-best-general-2', 'dining-best-company-dinner'];
const regions = [];
R.forEach(([slug, name, sido], i) => {
  const qs = Object.entries(K).filter(([k], j) => k === 'any' || (i !== 3 && (i + j) % 4 !== 3)).map(([kind, [ko, names]]) => ({
    slug: `places-dining${kind === 'any' ? '' : '-' + kind}--${slug}`, text: `${name} ${ko ? ko + ' ' : ''}맛집 추천해 줘`, kind, asked: 24, services: 6,
    list: names.map((n, j) => ({ id: `${slug}-${kind}-${j}`, name: `${n}${j ? '' : ` ${name}점`}`, hits: Math.max(1, Math.round(13 - j * 3 - rnd() * 4)), rank: +(1.4 + j * 0.8 + rnd()).toFixed(2), voters: Math.max(1, 6 - j - Math.round(rnd())), words: rnd() > 0.35 ? { wait: 1 + Math.round(rnd() * 4), ...(rnd() > 0.5 ? { room: 2 } : { park: 1 }) } : {}, also: rnd() > 0.6 ? [ALSO[Math.floor(rnd() * 4)]] : [] }))
  }));
  regions.push({ slug, name, sido, week: '2026-12-27', qs, ...(i % 2 ? {} : { cafe: { slug: `places-cafes--${slug}`, text: `${name} 카페 추천해 줘`, asked: 24, list: [{ name: '견본커피', hits: 7 }] } }) });
});
await writeFile(`${out}/meta.json`, JSON.stringify({ week: '2026-12-27', home: 'seoul-gangnam', regions: regions.map(({ slug }) => ({ slug })) }));
for (const r of regions) await writeFile(`${out}/regions/${r.slug}.json`, JSON.stringify(r));
console.log(`견본 ${regions.length}곳`);
