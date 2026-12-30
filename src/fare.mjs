// 예산 검토. 한 사람 예산을 그 시도의 외식비 평균과 견준다.
// 이 저장소에 적어 둔 하나뿐인 표다. 식당의 값이 아니라 시도의 평균이며, 식당을 정하는 데에는 쓰지 않는다.
// 행정안전부 지방물가정보공개 ‘개인서비스(외식비) 가격 현황’(조사: 국가데이터처). 삼겹살은 200g으로 바꾼 값, 냉면과 짜장면은 1인분. 세종은 충남에 들어 있다.
export const FARE = { month: '2026년 11월', from: '행정안전부', url: 'https://www.mois.go.kr/frt/sub/a02/lpid020101/screen.do' };
const PRICE = { // 시도: [삼겹살, 냉면, 짜장면]
  서울: [21509, 12692, 7808], 경기: [18373, 11034, 7621], 인천: [17856, 12083, 7083], 강원: [15963, 10667, 7167],
  대전: [18867, 11000, 7600], 충북: [15670, 9714, 6857], 충남: [17853, 10500, 7100], 광주: [16867, 10600, 7400],
  전북: [16400, 10500, 7200], 전남: [19728, 10000, 7167], 대구: [18342, 11750, 7167], 경북: [17434, 10346, 6846],
  부산: [18175, 12000, 7000], 울산: [18287, 10800, 7300], 경남: [19862, 10808, 6977], 제주: [17944, 9750, 7750]
};
PRICE.세종 = PRICE.충남;

const won = (v) => `${v.toLocaleString('ko-KR')}원`;
const BOWLS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];

// 예산으로 무엇을 먹을 수 있는가. { basis, says, short } 또는 null
//   basis 견준 값, says 통지서에 적는 말, short 단톡방과 방송에서 하는 말
export function fare(sido, cap, kind = 'any') {
  const p = PRICE[sido], here = sido === '세종' ? '충남(세종 포함)' : sido; if (!p || !(cap > 0) || kind === 'japanese' || kind === 'western') return null; // 일식과 양식은 표에 없다
  const [pork, noodle, jajang] = p;
  if (kind === 'chinese') {
    const n = Math.floor(cap / jajang), basis = `${here} 짜장면 평균 ${won(jajang)}`;
    if (!n) return { basis, says: `짜장면 한 그릇에 ${won(jajang - cap)} 모자랍니다.`, short: '짜장면 한 그릇이 안 됩니다' };
    const bowls = BOWLS[n] ? `${BOWLS[n]} 그릇` : `${n}그릇`;
    return { basis, says: `한 사람에 ${bowls} 값입니다. 탕수육 소스를 부을지는 규정에 없습니다.`, short: `짜장면 ${bowls} 값입니다` };
  }
  const n = Math.floor(cap / pork), left = cap - n * pork, basis = `${here} 삼겹살 200g 평균 ${won(pork)}`;
  if (!n) return { basis, says: `1인분에 ${won(pork - cap)} 모자랍니다. 점심을 든든히 드시고 오십시오.`, short: '삼겹살 1인분이 안 됩니다' };
  if (n > 4) return { basis, says: `${n}인분 값입니다. 배가 먼저 부릅니다.`, short: `삼겹살 ${n}인분 값입니다` };
  const lack = noodle - left;
  const [says, short] = lack <= 0 ? [`냉면까지 시켜도 ${won(-lack)} 남습니다.`, '냉면까지 됩니다'] : lack <= 1000 ? [`냉면까지는 ${won(lack)} 모자랍니다. 총무가 내지는 않습니다.`, `냉면까지는 ${won(lack)} 모자랍니다`] : lack <= noodle / 2 ? ['냉면은 둘이 한 그릇입니다.', '냉면은 둘이 한 그릇입니다'] : ['냉면은 없습니다.', '냉면은 없습니다'];
  return { basis, says: `${n}인분을 먹으면 ${won(left)} 남습니다. ${says}`, short: `삼겹살 ${n}인분, ${short}` };
}
