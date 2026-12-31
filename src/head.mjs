// 페이지마다 제목, 설명, 공유 그림, 정식 주소를 따로 단다. 모든 페이지의 <head>가 여기서 나온다.
import { esc, eun, iga, KINDS, questionUrl, ro, weekLabel } from './notice.mjs';

const MINE = '제가 고른 거 아닙니다';
const APPEAL = '제가 고른 거 아닙니다. 이의 신청은 두 번까지 받습니다. 세 번째로 신청하신 분은 다음 총무가 됩니다.';

// 어느 주소에 어떤 제목과 설명을 다는가. n은 그 페이지에 처음 떠 있는 통지서다.
export const META = {
  home: (n) => ({ path: '/', og: 'home', title: `${MINE}: 아무도 고르지 않은 회식 장소 결정 통지서`, desc: '회식 장소를 고르는 곳이 아니라 아무도 고르지 않은 것으로 만드는 곳입니다. 동네만 고르면 AI 답변을 규정대로 심사해 통지서를 쓰고, 팀장님 앞에서 전화로 통보합니다. 세 번째로 이의를 신청한 사람은 다음 총무가 됩니다. 출처 GenRank.com.', share: `${n.region.name} 회식 장소 결정 통지서`, ogDesc: APPEAL }),
  // /r/{동네}/
  region: (n) => ({ path: `/r/${n.region.slug}/`, og: n.region.slug, title: `${n.region.name} 회식 장소: ${eun(n.it.name)} ${MINE}`, desc: `${n.region.name} 회식 장소 결정 통지서. AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나온 ${iga(n.it.name)} 뽑혔습니다. 측정 ${weekLabel(n.region.week)}, 출처 GenRank.com.`, share: `${n.region.name} 회식 장소 결정 통지서`, ogDesc: APPEAL }),
  // /r/{동네}/{korean|chinese|japanese|western}/
  food: (n) => ({ path: `/r/${n.region.slug}/${n.q.kind}/`, og: `${n.region.slug}-${n.q.kind}`, title: `${n.region.name} ${KINDS[n.q.kind]} 회식: ${n.it.name} | ${MINE}`, desc: `“${n.q.text}”의 AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나온 ${ro(n.it.name)} 정했습니다. ${n.region.name} ${KINDS[n.q.kind]} 회식 장소 결정 통지서.`, share: `${n.region.name} ${KINDS[n.q.kind]} 회식 장소 결정 통지서`, ogDesc: APPEAL }),
  report: (line) => ({ path: '/report/', og: 'report', title: `회식 장소를 AI에게 물을 때 ‘맛집’이라고 묻지 마십시오 | ${MINE}`, desc: line, share: '조사 보고서: ‘맛집’이라고 묻지 마십시오', ogDesc: line }),
  rule: () => ({ path: '/rule/', og: 'rule', title: `회식장소 선정 규정 | ${MINE}`, desc: '웨이팅이 적힌 곳은 탈락, 다음 날 출근하면 2차 불허, 세 번째로 이의를 신청하면 다음 총무. 회식 장소를 정하는 규정 일곱 조입니다.', share: '회식장소 선정 규정', ogDesc: '세 번째로 이의를 신청한 사람은 다음 총무로 임명한다.' })
};

const FACE = 'https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;800&family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@400;700&display=swap';

// site 사이트 주소, base 그 경로, v 파일 내용 표시, q 이 페이지의 근거가 된 GenRank.com 질문
export function head(m, { site, base, v, week, q }) {
  const url = site + m.path, source = q ? questionUrl(q.slug) : 'https://www.genrank.com';
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: m.share, url, inLanguage: 'ko', dateModified: week, citation: { '@type': 'WebPage', name: 'GenRank.com', url: source } };
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1d3d33">
<title>${esc(m.title)}</title>
<meta name="description" content="${esc(m.desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(m.share)}">
<meta property="og:description" content="${esc(m.ogDesc)}">
<meta property="og:image" content="${site}/og/${m.og}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preload" as="style" href="${FACE}" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="${FACE}"></noscript>
<link rel="stylesheet" href="${base}style.css?v=${v}"><link rel="icon" href="${base}assets/icon.png"><link rel="apple-touch-icon" href="${base}assets/icon.png"><link rel="manifest" href="${base}app.webmanifest">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script></head>`;
}
