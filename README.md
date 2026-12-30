# 제가 고른 거 아닙니다

**회식 장소를 고르는 곳이 아니라, 아무도 고르지 않은 것으로 만드는 곳입니다.** 동네만 알려 주면 규정이 정하고, 위원회가 통지하고, 휴대폰이 사내 방송으로 발표합니다. 불만은 두 번까지 받습니다. **세 번째로 불만을 말한 사람은 다음 총무가 되고 임명장이 나옵니다.**

**[통지서 받으러 가기](https://chongmu-tokki.github.io/not-my-choice/)** · [조사 보고서](https://chongmu-tokki.github.io/not-my-choice/report/) · [회식장소 선정 규정](https://chongmu-tokki.github.io/not-my-choice/rule/) · [28초 소개 영상](https://youtu.be/04At5WJSFX4)

![휴대폰에서 본 화면 다섯 장: 첫 화면, 심사 경과, 사내 방송, 세 번째 신청인의 임명장, 조사 보고서](docs/phone.jpg)

- **누가, 언제 여나:** 팀장님이 “회식 장소, 알아서 잡아 봐~”라고 한 순간의 총무와 막내. 어디를 골라도 “멀다, 좁다, 비싸다”를 듣는 사람입니다.
- **열면 바로 보이는 것:** 통지서가 이미 한 장 나와 있습니다. 동네만 바꾸고 단톡방에 보내면 끝입니다.
- **다시 여는 때:** 다음 회식이 잡혔을 때(지난번에 간 곳은 이 기기의 회식 대장에서 읽어 빼 줍니다), 단톡방의 누가 불만을 말했을 때, 임명장을 받았을 때, 새 자료가 나온 월요일에.
- 자료 출처: [GenRank.com](https://www.genrank.com) · 만든 곳: 인스타그램 [총무토끼](https://www.instagram.com/chongmu_tokki/)

## 자료에서 찾은 것

**‘맛집’이라고 묻지 마십시오. ‘한식 맛집’으로 두 글자만 더 쓰면 동네 59곳 가운데 55곳에서 1등이 바뀝니다.** 답변에 ‘룸’이 적힌 1등은 0곳에서 20곳으로 늘고, ‘웨이팅’이 적힌 1등은 17곳에서 5곳으로 줄었습니다(12월 27일 주). 그리고 ‘맛집’ 1등 75곳 가운데 34곳은 회식 심사에서 탈락합니다. 줄을 서야 하거나, 너무 빨리 먹게 되거나, ‘소개팅 맛집’에도 나오는 곳입니다.

이 숫자는 손으로 적은 것이 아니라 페이지를 만들 때마다 다시 셉니다([`src/report.mjs`](src/report.mjs)). 동네마다 어느 식당이 어느 질문에서 나왔는지, GenRank.com의 질문 페이지로 가는 링크와 함께 [보고서](https://chongmu-tokki.github.io/not-my-choice/report/)에 모두 싣습니다.

## GenRank.com 자료에 엮은 것

| GenRank.com에서 온 것 | 엮은 것 | 통지서에 나오는 것 |
|---|---|---|
| 동네 맛집, 한식, 중식, 일식, 양식 질문의 답변 | 규정 일곱 조([`src/rule.mjs`](src/rule.mjs)) | 결정, 그리고 누가 왜 탈락했는지 |
| ‘소개팅 맛집’ 질문의 답변 | 같은 식당 찾기 | 팀장님과 마주 앉게 될 곳은 탈락 |
| 답변에 적힌 ‘룸’, ‘단체’ | 우리 팀의 인원 | 일곱 명부터는 룸이 적힌 곳을 먼저 |
| 동네의 시도와 음식 | 행정안전부 외식비 평균(2026년 11월, [`src/fare.mjs`](src/fare.mjs)) | “삼겹살 1인분을 먹으면 8,491원 남습니다. 냉면은 둘이 한 그릇입니다.” |
| 카페 질문의 답변 | 2027년 관공서 공휴일 | 다음 날이 쉬는 날일 때만 2차 허가, 갈 카페 |
| 정해진 식당 | 휴대폰의 한국어 목소리, 달력 파일, 지도, 단톡방 | 사내 방송, 일정, 이의 신청이 이어지는 주소 |

식당 이름과 답변 수는 모두 API 응답에서 옵니다. 저장소에 적어 둔 표는 외식비 평균과 공휴일 둘뿐이고, 둘 다 식당을 정하는 데에는 쓰지 않습니다.

## 하는 일

1. **심사와 결정:** 최근 네 주 동안 이름이 나온 답변이 많은 차례로 심사해서 처음 통과한 곳으로 정합니다. 탈락한 곳의 이름과 사유, 답변 수를 통지서에 모두 적습니다.
2. **사내 방송:** 단추를 누르면 차임벨이 울리고, 휴대폰의 한국어 목소리가 장소를 대신 발표합니다. 목소리가 없는 기기에서는 글자만 크게 뜹니다.
3. **이의 신청:** 단톡방의 누구나 주소를 열고 사유를 적어 신청합니다. 두 번까지는 다음 곳으로 다시 정합니다. ‘그냥 별로’는 기각됩니다. 세 번째 신청인은 다음 총무입니다.
4. **전달:** 공유 창, 붙여 넣을 글, 통지서 그림, 일정 파일(.ics), 지도, 같은 통지서가 다시 열리는 주소.
5. **매주 새로:** 측정이 끝나면 자동으로 다시 만듭니다. 한 주 사이에 장소가 바뀐 동네를 통지서와 보고서에 적습니다. 이미 보낸 통지서의 장소는 바뀌지 않습니다.

GenRank.com이 매기는 점수 순위와 차례가 다를 수 있습니다. 여기서는 이름이 나온 답변의 수와 답변에 적힌 낱말만 셉니다. 맛이나 가격을 잰 것이 아니며, 답변에 ‘룸’이 적혔다는 것이지 룸이 있는지 확인한 것은 아닙니다.

## 주소마다 제목, 설명, 공유 그림이 다릅니다

페이지 267개를 미리 만들어 둡니다. 제목 267개, 설명 267개, 공유 그림 267장이 모두 다르고, 첫 HTML에 통지서가 들어 있습니다. 색인을 막지 않고 [사이트맵](https://chongmu-tokki.github.io/not-my-choice/sitemap.xml)에 모두 적습니다. 12월 27일 주에 만든 페이지에서 옮긴 것입니다.

| 주소 | 제목 | 공유 그림 |
|---|---|---|
| [`/`](https://chongmu-tokki.github.io/not-my-choice/) | 제가 고른 거 아닙니다: 아무도 고르지 않은 회식 장소 결정 통지서 | [`og/home.jpg`](https://chongmu-tokki.github.io/not-my-choice/og/home.jpg) |
| [`/r/seoul-gangnam/`](https://chongmu-tokki.github.io/not-my-choice/r/seoul-gangnam/) | 강남 회식 장소: 중화객잔수 강남점은 제가 고른 거 아닙니다 | [`og/seoul-gangnam.jpg`](https://chongmu-tokki.github.io/not-my-choice/og/seoul-gangnam.jpg) |
| [`/r/seoul-gangnam/korean/`](https://chongmu-tokki.github.io/not-my-choice/r/seoul-gangnam/korean/) | 강남 한식 회식: 조양관한정식 강남본점 \| 제가 고른 거 아닙니다 | [`og/seoul-gangnam-korean.jpg`](https://chongmu-tokki.github.io/not-my-choice/og/seoul-gangnam-korean.jpg) |
| [`/r/busan-haeundae/`](https://chongmu-tokki.github.io/not-my-choice/r/busan-haeundae/) | 해운대 회식 장소: 아미산은 제가 고른 거 아닙니다 | [`og/busan-haeundae.jpg`](https://chongmu-tokki.github.io/not-my-choice/og/busan-haeundae.jpg) |
| [`/r/jeju/`](https://chongmu-tokki.github.io/not-my-choice/r/jeju/) | 제주 회식 장소: 스시 호시카이는 제가 고른 거 아닙니다 | [`og/jeju.jpg`](https://chongmu-tokki.github.io/not-my-choice/og/jeju.jpg) |
| [`/report/`](https://chongmu-tokki.github.io/not-my-choice/report/) | 회식 장소를 AI에게 물을 때 ‘맛집’이라고 묻지 마십시오 \| 제가 고른 거 아닙니다 | [`og/report.jpg`](https://chongmu-tokki.github.io/not-my-choice/og/report.jpg) |
| [`/rule/`](https://chongmu-tokki.github.io/not-my-choice/rule/) | 회식장소 선정 규정 \| 제가 고른 거 아닙니다 | [`og/rule.jpg`](https://chongmu-tokki.github.io/not-my-choice/og/rule.jpg) |

동네 75곳(`/r/{동네}/`)과 그 동네의 한식, 중식, 일식, 양식(`/r/{동네}/korean/` 등)이 같은 모양입니다. 통지서의 식당 이름 바로 아래와 탈락한 곳마다 그 답변을 모은 GenRank.com 질문 페이지로 가는 링크가 있습니다. 통지서 한 장에 네 개에서 열두 개입니다.

## 휴대폰에서 잰 것

12월 30일에 만든 페이지를 휴대폰 화면으로 재었습니다.

| Lighthouse(모바일) | 성능 | 접근성 | 권장 사항 | 검색 | 첫 글자가 보일 때까지 |
|---|---|---|---|---|---|
| `/` | 99 | 100 | 100 | 100 | 1.1초 |
| `/r/seoul-gangnam/` | 100 | 100 | 100 | 100 | 0.9초 |
| `/r/seoul-gangnam/korean/` | 98 | 100 | 100 | 100 | 0.9초 |
| `/report/` | 100 | 100 | 100 | 100 | 1.1초 |
| `/rule/` | 100 | 100 | 100 | 100 | 0.8초 |

너비 320, 360, 390, 412, 430px에서 이 다섯 쪽을 열어 보았습니다. 스물다섯 번 모두 옆으로 넘치는 것이 없고, 가장 작은 글자는 13px, 가장 낮은 단추는 44px입니다([`scripts/phone.mjs`](scripts/phone.mjs)로 다시 잴 수 있습니다). 휴대폰에서는 결정된 식당과 단추 두 개가 화면 아래에 붙어 있어 엄지로 닿습니다. 글꼴은 공문에 쓰는 명조, 팀장님 쪽지의 손글씨, 칸을 채우는 고딕 셋입니다.

## 막혔을 때

| 이럴 때 | 화면에 나오는 것 |
|---|---|
| 답변에 나온 식당이 없는 동네 | “통지할 곳이 없습니다. 옆 동네를 골라 주십시오.” |
| 동네 자료가 늦게 올 때 | “통지서를 가져오는 중입니다” |
| 가져오다 끊겼을 때 | “통지서가 오다가 멈췄습니다. 총무 잘못은 아닙니다.”와 다시 가져오기 단추 |
| API가 멈추거나 하루 몫을 다 썼을 때 | 마지막 자료로 만든 사이트를 그대로 두고, 어느 주 자료인지와 새 자료가 늦어진다는 말을 적음 |
| 공유 창이나 한국어 목소리가 없는 기기 | 글을 복사하고, 글자로 발표 |

## 돌려 보기

Node.js 20 이상이 필요합니다.

```sh
npm ci
npm test

# 열쇠 없이 화면만 보기 (지어낸 식당 이름)
npm run sample && npm run build && npm start

# 실제 자료 (열쇠: https://www.genrank.com/api-key)
GENRANK_API_KEY=... npm run fetch && npm run build && npm run og && npm start
```

`npm run og`는 공유 그림을 만듭니다. 나눔명조와 나눔손글씨 펜 글꼴이 깔려 있어야 합니다(우분투: `fonts-nanum`, `fonts-nanum-extra`).

| 환경 변수 | 뜻 |
|---|---|
| `GENRANK_API_KEY` | GenRank API 열쇠. 저장소에서는 Actions Secret으로만 둡니다 |
| `SITE_URL` | 사이트 주소. 정식 주소, 사이트맵, 공유 그림에 쓰입니다 |
| `DATA_DIR`, `OUT_DIR` | 자료와 결과 폴더 (기본 `data`, `dist`) |
| `FORCE=1` | 같은 주라도 다시 받기 |

## 쓴 API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/runs?scope=regional` | 새 주의 측정이 끝났는지 확인. 끝난 주가 그대로면 여기서 멈춥니다 |
| `GET /api/v2/regions` | 동네 이름, 시도, 공개된 질문 |
| `GET /api/v2/questions/results?region_id=` | 동네마다 한 번. 네 주 동안 이름이 나온 수(`cells_4w`)와 이번 주 답변 글 |
| `GET /api/v2/questions/results` | 전국 질문 아홉 개. 다른 질문에도 나온 식당 찾기 |

동네는 질문에 적힌 말로 부릅니다. 행정 구역이 ‘서구’라도 질문이 “둔산 맛집 추천해 줘”이면 둔산입니다.

동네 75곳이면 한 주에 80번쯤 묻습니다. 1분 30번을 넘지 않게 간격을 두고, 429와 5xx는 `Retry-After`만큼 기다렸다가 다시 묻습니다. 하루 몫을 다 쓰면 받은 동네까지만 새 자료로 바꾸고 나머지는 지난주 자료로 둡니다. 동네마다 자기 측정 주를 적습니다. 일요일은 GenRank.com이 측정하는 날이라 묻지 않고, 새 주는 월요일 아침부터 받습니다.

## 자료를 다루는 법

- 답변 글은 저장하지 않습니다. 식당 이름, 나온 수, 낱말이 나온 답변의 수만 남깁니다.
- 답변에서 식당 이름이 나온 줄과 바로 다음 두 줄만 그 식당 이야기로 봅니다. ‘웨이팅 없이’, ‘대기업’처럼 뜻이 다른 말과 간판에 든 글자(‘다이닝룸’)는 세지 않습니다.
- 받은 자료는 저장소에 올리지 않습니다. 다시 만들 때는 지금 떠 있는 사이트에서 가져오고, 새 주가 끝났을 때만 API에 묻습니다.
- 열쇠는 화면, 저장소, 만들어진 파일 어디에도 들어가지 않습니다(`test/fetch.test.mjs`에서 확인합니다).
- 회식 대장과 신청인 이름은 서버로 가지 않습니다. 대장은 그 기기에만, 신청인 이름은 단톡방에 보내는 주소에만 있습니다.
- 외식비는 [행정안전부 지방물가정보공개](https://www.mois.go.kr/frt/sub/a02/lpid020101/screen.do)의 2026년 11월 시도별 평균(조사: 국가데이터처)입니다. 그 식당의 값이 아니며, 표에 없는 일식과 양식은 견주지 않습니다.

## 폴더

```
src/      규정(rule), 통지서 글(notice), 예산 검토(fare), 보고서(report), 답변 세기(digest), 동네 묶기(region)
          화면(app, style), 방송(broadcast), 일정(calendar), 대장(ledger), 그림(paint)
scripts/  자료 받기(fetch), 페이지 만들기(build), 공유 그림(og), 견본 자료(sample), 휴대폰 재기(phone)
test/     가짜 API로 처음부터 끝까지 돌려 보는 시험과 규정 조문마다의 시험
```

자바스크립트 묶음 도구나 화면 틀은 쓰지 않습니다.

## 라이선스

코드는 [MIT](LICENSE). `assets/`의 총무토끼 캐릭터 그림은 총무토끼의 것이며 MIT에 들어가지 않습니다. 자료는 GenRank.com의 약관을 따릅니다.
