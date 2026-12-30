# 제가 고른 거 아닙니다

**식당을 추천하는 서비스가 아닙니다. 추천은 AI가 이미 했습니다. 여기서는 그 추천을 회식 규정으로 떨어뜨리고, 고른 사람을 없앱니다.** 동네만 알려 주면 규정이 정하고, 위원회가 공문으로 통지하고, 휴대폰이 사내 방송으로 발표합니다. 불만은 두 번까지 받습니다. 세 번째로 불만을 말한 사람은 다음 총무가 되고 임명장이 나옵니다.

**[통지서 받으러 가기](https://chongmu-tokki.github.io/not-my-choice/)** · [조사 보고서](https://chongmu-tokki.github.io/not-my-choice/report/) · [회식장소 선정 규정](https://chongmu-tokki.github.io/not-my-choice/rule/) · [28초 소개 영상](https://youtu.be/04At5WJSFX4)

![휴대폰에서 본 화면 다섯 장: 첫 화면, 심사 경과, 사내 방송, 세 번째 신청인의 임명장, 조사 보고서](docs/phone.jpg)

팀장님이 “회식 장소, 알아서 잡아 봐~”라고 한 순간의 총무와 막내가 엽니다. 열면 통지서가 이미 한 장 나와 있고, 동네만 바꿔 단톡방에 보내면 끝입니다. 다음 회식이 잡히거나 누가 불만을 말하면 다시 엽니다. 지난번에 간 곳은 빼 줍니다.

## 자료에서 찾은 것 (12월 27일 주)

**‘맛집’이라고 물으면 룸이 안 나옵니다.** 같은 동네에 “강남 맛집 추천해 줘”와 “강남 중식 맛집 추천해 줘”를 물은 답변을 나란히 세었습니다. 두 글자 차이입니다.

| 붙인 말 | 견준 식당 | ‘맛집’ 답변에 룸이 적힌 곳 | 붙여 물은 답변에 룸이 적힌 곳 |
|---|---|---|---|
| 중식 | 동네 46곳, 230곳씩 | 2곳 | **59곳** |
| 일식 | 동네 37곳, 185곳씩 | 1곳 | **45곳** |
| 한식 | 동네 59곳, 295곳씩 | 4곳 | **58곳** |
| 양식 | 동네 47곳, 235곳씩 | 1곳 | **19곳** |

답변이 짧아서가 아닙니다. ‘웨이팅’은 ‘맛집’ 쪽에 더 많이 적혔습니다(46곳과 38곳). **동네 맛집 1등 75곳 가운데 34곳은 회식 심사에서 탈락합니다.** 줄을 서야 하거나, 너무 빨리 먹게 되거나, ‘소개팅 맛집’에도 나오는 곳입니다. 숫자는 페이지를 만들 때마다 다시 세고([`src/report.mjs`](src/report.mjs)), 동네마다 원문 링크를 보고서에 답니다.

## 쓴 GenRank.com API ([`scripts/fetch.mjs`](scripts/fetch.mjs))

| 주소 (`https://www.genrank.com/api/v2` 뒤) | 쓰는 곳 |
|---|---|
| `/runs?scope=regional&weeks=4` | 새 주의 측정이 끝났는지 확인. 그대로면 여기서 멈춤 |
| `/regions` | 동네 이름, 시도, 공개된 질문 |
| `/questions/results?region_id=&slugs=` | 동네마다 한 번. 네 주 동안 이름이 나온 수(`cells_4w`)와 이번 주 답변 |
| `/questions/results?slugs=` | 전국 질문 아홉 개. ‘소개팅 맛집’에도 나온 식당 찾기 |

통지서의 식당마다 그 답변을 모은 GenRank.com 질문 페이지로 가는 링크와 측정 주를 적습니다. 월요일 아침부터 새 주를 받아 저절로 다시 만듭니다. 1분 30번을 넘지 않고 429와 5xx는 `Retry-After`만큼 기다립니다. 열쇠는 GitHub Actions Secret에만 있고 화면, 저장소, 만든 파일에는 없습니다([`test/fetch.test.mjs`](test/fetch.test.mjs)에서 확인).

여기에 규정 일곱 조([`src/rule.mjs`](src/rule.mjs)), 우리 팀 인원, 행정안전부 외식비 평균([`src/fare.mjs`](src/fare.mjs)), 관공서 공휴일을 엮습니다. “삼겹살 1인분을 먹으면 8,491원 남습니다. 냉면은 둘이 한 그릇입니다.”

## 하는 일

1. **떨어뜨리기:** AI가 많이 말한 식당부터 규정 일곱 조에 비추어 하나씩 떨어뜨리고, 처음 살아남은 곳으로 정합니다. 탈락한 곳의 이름과 사유, 답변 수를 통지서에 모두 적습니다.
2. **사내 방송:** 단추를 누르면 차임벨이 울리고 휴대폰의 한국어 목소리가 장소를 대신 발표합니다.
3. **이의 신청:** 단톡방의 누구나 주소를 열고 신청합니다. 두 번까지는 다음 곳으로 다시 정하고, ‘그냥 별로’는 기각하고, 세 번째 신청인은 다음 총무로 임명합니다.
4. **전달:** 공유 창, 붙여 넣을 글, 통지서 그림, 일정 파일, 지도, 같은 통지서가 다시 열리는 주소.
5. **매주 새로:** 한 주 사이에 장소가 바뀐 동네를 적습니다. 이미 보낸 통지서의 장소는 바뀌지 않습니다.

맛이나 가격을 잰 것이 아닙니다. 답변에 ‘룸’이 적혔다는 것이지 룸이 있는지 확인한 것은 아니며, GenRank.com의 점수 순위와 차례가 다를 수 있습니다.

## 막혔을 때 ([`src/trouble.mjs`](src/trouble.mjs))

| 이럴 때 | 화면에 나오는 것 |
|---|---|
| 답변에 식당이 없는 동네 | “통지할 곳이 없습니다. 옆 동네를 골라 주십시오.” |
| 자료가 늦게 올 때 | “통지서를 가져오는 중입니다.” |
| 9초가 지나거나 끊겼을 때 | “통지서가 오다가 멈췄습니다. 총무 잘못은 아닙니다.”와 다시 가져오기 단추 |
| API의 하루 몫을 다 썼을 때 | 받은 동네만 새로 바꾸고, 나머지는 어느 주 자료인지 적음 |
| API가 멈췄을 때 | 마지막 자료로 계속 열림. 16일이 지나면 “새 자료가 늦어지고 있습니다.” |

## 페이지마다 다른 제목, 설명, 공유 그림 ([`src/head.mjs`](src/head.mjs))

페이지 267개를 미리 만들어 첫 HTML에 통지서 전문을 넣습니다. 제목, 설명, 공유 그림이 모두 다르고 [사이트맵](https://chongmu-tokki.github.io/not-my-choice/sitemap.xml)에 다 있습니다.

| 주소 | 제목 |
|---|---|
| [`/r/seoul-gangnam/`](https://chongmu-tokki.github.io/not-my-choice/r/seoul-gangnam/) | 강남 회식 장소: 중화객잔수 강남점은 제가 고른 거 아닙니다 |
| [`/r/seoul-gangnam/korean/`](https://chongmu-tokki.github.io/not-my-choice/r/seoul-gangnam/korean/) | 강남 한식 회식: 조양관한정식 강남본점 \| 제가 고른 거 아닙니다 |
| [`/r/busan-haeundae/japanese/`](https://chongmu-tokki.github.io/not-my-choice/r/busan-haeundae/japanese/) | 해운대 일식 회식: 천상일식 \| 제가 고른 거 아닙니다 |

```js
// 동네 페이지의 제목과 설명. n은 그 페이지에 처음 떠 있는 통지서
region: (n) => ({ path: `/r/${n.region.slug}/`, og: n.region.slug, title: `${n.region.name} 회식 장소: ${eun(n.it.name)} ${MINE}`,
  desc: `${n.region.name} 회식 장소 결정 통지서. AI 답변 ${n.q.asked}개 가운데 ${n.it.hits}개에 나온 ${iga(n.it.name)} 뽑혔습니다. …` })
```

## 화면과 휴대폰 ([`src/style.css`](src/style.css))

초록 게시판(`#1d3d33`) 위에 흰 공문 한 장, 명조 글씨, 빨간 관인, 팀장님의 노란 쪽지. 카드나 그래프를 늘어놓지 않고 종이 한 장으로 읽게 했습니다.

모든 페이지에 `<meta name="viewport" content="width=device-width,initial-scale=1">`를 답니다. 휴대폰에서는 결정된 식당과 단추 두 개가 화면 아래에 붙어 엄지로 닿고, 넓은 화면은 두 칸입니다.

```css
@media (max-width:899px){ .do.first{position:sticky;bottom:0;padding:14px 18px calc(12px + env(safe-area-inset-bottom))} }
@media (min-width:900px){ .two{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr)} }
```

너비 320, 360, 390, 412, 430px에서 다섯 쪽을 재면 옆으로 넘침 0px, 가장 작은 글자 13px, 가장 낮은 단추 44px입니다([`scripts/phone.mjs`](scripts/phone.mjs)). Lighthouse 모바일은 성능 97~100, 접근성, 권장 사항, 검색 모두 100입니다.

## 돌려 보기

```sh
npm ci && npm test
npm run sample && npm run build && npm start    # 열쇠 없이, 지어낸 식당 이름으로
GENRANK_API_KEY=... npm run fetch && npm run build && npm run og && npm start    # 실제 자료
```

Node.js 20 이상. 환경 변수, 폴더, 자료를 다루는 법은 [docs/details.md](docs/details.md)에 있습니다. 코드는 [MIT](LICENSE), 총무토끼 그림은 총무토끼의 것, 자료는 GenRank.com의 약관을 따릅니다. 만든 곳: [총무토끼](https://www.instagram.com/chongmu_tokki/)
