# 제가 고른 거 아닙니다

**식당을 추천하는 서비스가 아닙니다. 추천은 AI가 이미 했습니다. 여기서는 그 추천을 회식 규정으로 떨어뜨리고, 고른 사람을 없앱니다.** 동네만 고르면 규정이 장소를 정합니다. 그리고 위원회가 총무의 휴대폰으로 전화를 걸어 팀장님 앞에서 통보합니다. 불만은 번호로 받습니다. 세 번째로 번호를 누른 사람은 다음 총무가 되고 임명장이 나옵니다.

**[통지서 받으러 가기](https://chongmu-tokki.github.io/not-my-choice/)** · [조사 보고서](https://chongmu-tokki.github.io/not-my-choice/report/) · [회식장소 선정 규정](https://chongmu-tokki.github.io/not-my-choice/rule/) · [28초 소개 영상](https://youtu.be/04At5WJSFX4)

![휴대폰에서 본 화면 다섯 장: 첫 화면, 울리는 전화, 장소를 통보하는 통화, 세 번째 신청인의 임명장, 조사 보고서](docs/phone.jpg)

팀장님이 “회식 장소, 알아서 잡아 봐~”라고 한 순간의 총무와 막내가 엽니다. 묻는 것은 한 문장이고, 열면 통지서가 이미 한 장 나와 있습니다. 동네만 바꾸고 ‘전화로 통보받기’나 ‘단톡방에 보내기’를 누르면 끝입니다.

**다시 여는 까닭은 셋입니다.** 매주 월요일에 새 측정으로 통지서가 바뀌고, [달력으로 구독](src/calendar.mjs)하면 가입이나 앱 없이 그 주의 장소가 달력에 들어옵니다. 다시 열면 지난번에 고른 동네가 그대로 있습니다. 지난번에 간 식당은 다음 심사에서 빠집니다.

## 전화로 통보하기 ([`src/phone.mjs`](src/phone.mjs))

휴대폰을 팀장님 앞에 내려놓으면 10초 뒤에 전화가 울립니다. 받으면 위원회가 날짜, 인원, 장소를 말하고 불만을 번호로 받습니다.

| 누르면 | 위원회의 대답 |
|---|---|
| 1 또 거기야, 2 너무 멀어, 3 예약이 안 된대 | “받아들입니다.” 규정대로 다음 곳을 정해 그 이름을 말함. 두 번까지 |
| 4 그냥 별로 | “기각합니다. ‘그냥’은 사유가 아닙니다.” |
| 0 총무 바꿔 | “총무가 전화를 받지 않습니다. 받더라도 결정할 권한은 없습니다.” |
| 세 번째 이의 | “방금 번호를 누르신 분을 다음 회식 총무로 임명합니다.” |
| 5, 6, 7, 8, 9 | “없는 번호입니다. 회식은 있습니다.” |
| 거절 | 결정은 그대로이고 다시 옴. 세 번 거절하면 문서로 통지 |

통화에서 바뀐 결정은 종이 통지서와 단톡방 주소에도 똑같이 남습니다. 실제 전화를 거는 것은 아니고, 소리 파일도 없습니다. 벨과 번호 소리는 그 자리에서 만들고 말은 휴대폰에 든 한국어 목소리가 읽습니다([`src/voice.mjs`](src/voice.mjs)). 소리를 못 내는 기기에서는 글자가 차례로 넘어갑니다.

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

## 통지서에 적는 것 ([`src/notice.mjs`](src/notice.mjs))

1. **앞면:** 장소, 일시, 인원, 예산, 탈락한 곳과 사유, 2차 허가. 근거는 ‘별첨’에 접어 둡니다. AI가 많이 말한 식당부터 규정 일곱 조에 비추어 하나씩 떨어뜨리고, 처음 살아남은 곳으로 정합니다.
2. **별첨:** 식당마다 답변 수와 GenRank.com 원문 링크, 탈락한 까닭, 예산을 견준 근거.
3. **이의 신청:** 단톡방의 누구나 주소를 열고 신청합니다. 전화의 번호와 같은 규칙입니다.
4. **전달:** 공유 창, 붙여 넣을 글, 통지서 그림, 사내 방송, 일정 파일, 지도, 같은 통지서가 다시 열리는 주소.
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

초록 게시판(`#1d3d33`) 위에 흰 공문 한 장, 명조 글씨, 빨간 관인, 팀장님의 노란 쪽지. 카드나 그래프를 늘어놓지 않고 종이 한 장으로 읽게 했습니다. 전화 화면의 번호판도 같은 종이에 찍었습니다.

모든 페이지에 `<meta name="viewport" content="width=device-width,initial-scale=1">`를 답니다. 휴대폰에서는 결정된 식당과 단추 두 개가 화면 아래에 붙어 엄지로 닿고, 넓은 화면은 두 칸입니다.

```css
@media (max-width:899px){ .do.first{position:sticky;bottom:0;padding:14px 18px calc(12px + env(safe-area-inset-bottom))} }
@media (min-width:900px){ .two{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr)} }
```

너비 320, 360, 390, 412, 430px에서 다섯 쪽과 전화 화면 셋을 재면 마흔 번 모두 넘침 0px, 가장 작은 글자 13px, 가장 낮은 단추 44px입니다([`scripts/phone.mjs`](scripts/phone.mjs)). 작은 휴대폰(320×568px)에서도 번호판과 끊기 단추가 한 화면에 들어옵니다. Lighthouse 모바일은 성능 98~100, 접근성, 권장 사항, 검색 모두 100입니다.

## 돌려 보기

```sh
npm ci && npm test
npm run sample && npm run build && npm start    # 열쇠 없이, 지어낸 식당 이름으로
GENRANK_API_KEY=... npm run fetch && npm run build && npm run og && npm start    # 실제 자료
```

Node.js 20 이상. 환경 변수, 폴더, 자료를 다루는 법은 [docs/details.md](docs/details.md)에 있습니다. 코드는 [MIT](LICENSE), 총무토끼 그림은 총무토끼의 것, 자료는 GenRank.com의 약관을 따릅니다. 만든 곳: [총무토끼](https://www.instagram.com/chongmu_tokki/)
