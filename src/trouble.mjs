// 막혔을 때 화면에 나오는 말을 한곳에 모았다. 통지서(notice.mjs)와 화면(app.mjs)이 여기서 가져다 쓴다.
const slip = (title, text, more = '') => `<div class="paper none"><h2>${title}</h2><p>${text}</p>${more}</div>`;

// 빈 결과: 그 동네를 물은 답변에 식당 이름이 하나도 없을 때
export const emptyHtml = (place) => slip('통지할 곳이 없습니다', `${place}에서는 이번 주 답변에 나온 식당이 없습니다. 옆 동네를 골라 주십시오.`);

// 느린 응답: 동네 자료를 기다리는 동안. PATIENCE가 지나면 아래의 끊김으로 넘어간다
export const PATIENCE = 9000;
export const waitingHtml = () => slip('통지서를 가져오는 중입니다', '잠시만 기다려 주십시오.');

// 끊김: 인터넷이 끊겼거나 서버가 오류를 냈을 때. 단추를 누르면 같은 동네를 다시 가져온다
export const brokenHtml = () => slip('통지서가 오다가 멈췄습니다', '인터넷 연결을 확인하고 다시 눌러 주십시오. 총무 잘못은 아닙니다.', '<p><button type="button" id="again">다시 가져오기</button></p>');

// GenRank.com API의 하루 몫을 다 써서 이 동네만 지난주 자료일 때
export const behind = (place, week) => `${place}은(는) 아직 ${week} 자료입니다. 하루에 물을 수 있는 횟수를 다 써서, 다음 날 아침에 다시 받습니다.`;

// GenRank.com API가 멈춰 새 자료가 LATE일 넘게 오지 않을 때. 사이트는 마지막 자료로 계속 열린다
export const LATE = 16;
export const late = (week) => `새 자료가 늦어지고 있습니다. 지금은 마지막으로 받은 ${week} 자료로 정합니다.`;

// 복사가 막힌 기기
export const NO_COPY = '복사가 막혀 있습니다. 통지서 그림을 저장해 보내 주십시오.';
