// GenRank 응답 하나(질문 하나)를 통지서에 쓸 작은 자료로 줄인다.
// 답변 글은 저장하지 않는다. 낱말이 나온 답변의 수만 센다.

// 회식 심사에 쓰는 낱말. ‘대기업’이나 ‘웨이팅 없이’처럼 뜻이 다른 말은 아래에서 먼저 지운다.
export const WORDS = {
  wait: /웨이팅|대기|줄을?\s*서/,
  shut: /재료\s*소진|조기\s*(?:마감|소진|품절)|일찍\s*(?:마감|문을?\s*닫)|점심(?:에)?만|점심\s*(?:영업|장사)|저녁\s*영업(?:은|을|이)?\s*(?:안|하지|없)|오후\s*[2-5]시까지/,
  room: /룸|개별실|별실|프라이빗/,
  group: /단체|회식/,
  book: /예약/,
  drink: /소주|맥주|와인|사케|하이볼|막걸리|안주|위스키|칵테일/,
  alone: /혼밥|혼자/,
  park: /주차|발렛/,
  dear: /비싼|비싸|고가(?!네|옥|집)|가격대가\s*(?:있|높)|가격이\s*(?:높|있)|가격\s*부담/,
  cheap: /가성비|저렴|합리적/
};
const NOT = /대기업|대기실|대기권|룸메이트|룸서비스|쇼룸|(?:웨이팅|대기|줄\s*서는\s*일)(?:\s*시간)?(?:이|가|은|는|도)?\s*(?:거의\s*|별로\s*|비교적\s*)?(?:없|적|짧)[가-힣]*/g;

const strip = (s) => String(s || '').replace(/[*_#>`]/g, '');

// 식당 이름이 나온 줄과 바로 다음 두 줄까지를 그 식당 이야기로 본다.
// 다음 식당 이름이 나오면 거기서 끊는다.
export function linesAbout(text, name, others = []) {
  const lines = strip(text).split(/\n+/);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes(name)) continue;
    out.push(lines[i]);
    for (let j = i + 1; j < Math.min(lines.length, i + 3); j++) {
      if (others.some((o) => o !== name && lines[j].includes(o))) break;
      out.push(lines[j]);
    }
  }
  return out.join('\n');
}

// 식당 이야기에 어떤 낱말이 있는가. 간판에 든 글자(‘다이닝룸’ 같은)는 세지 않는다.
export function wordsIn(about, name) {
  const s = about.split(name).join(' ').replace(NOT, ' ');
  return Object.keys(WORDS).filter((k) => WORDS[k].test(s));
}

// 한 주의 답변에서 AI 하나하나가 첫 번째로 댄 이름. 통지서의 표결 결과가 된다
export const firsts = (result) => (result.responses || []).filter((r) => r.status === 'ok').flatMap((r) => {
  const [e] = (r.entities || []).filter((x) => x.rank).sort((a, b) => a.rank - b.rank);
  return e ? [[r.model_id, e.name]] : [];
});

export function digest(result, { keep = 5 } = {}) {
  const q = result.question;
  const cells = result.cells_4w?.cells || [];
  const byEntity = new Map();
  const trials = new Map();
  for (const c of cells) {
    trials.set(c.model_id, Math.max(trials.get(c.model_id) || 0, c.trials));
    const e = byEntity.get(c.entity_id) || { mentions: 0, sum: 0, models: new Set() };
    e.mentions += c.mentions;
    if (c.mentions && c.mean_rank != null) e.sum += c.mean_rank * c.mentions;
    if (c.mentions) e.models.add(c.model_id);
    byEntity.set(c.entity_id, e);
  }
  const asked = [...trials.values()].reduce((a, b) => a + b, 0);
  const names = new Map((result.entities || []).map((e) => [e.id, e]));
  const ok = (result.responses || []).filter((r) => r.status === 'ok');
  const all = [...names.values()].map((e) => e.name);
  const list = [...byEntity.entries()]
    .filter(([id, e]) => names.has(id) && e.mentions > 0)
    .map(([id, e]) => ({
      id: names.get(id).slug || id,
      name: names.get(id).name,
      hits: e.mentions,
      rank: +(e.sum / e.mentions).toFixed(2),
      voters: e.models.size
    }))
    .sort((a, b) => b.hits - a.hits || a.rank - b.rank || b.voters - a.voters || a.name.localeCompare(b.name, 'ko'))
    .slice(0, keep);
  for (const it of list) {
    it.words = {};
    for (const r of ok) {
      const about = linesAbout(r.response_text, it.name, all);
      for (const k of about ? wordsIn(about, it.name) : []) it.words[k] = (it.words[k] || 0) + 1;
    }
  }
  const called = new Map((result.models || []).map((m) => [m.model_id, m.name || m.model_id]));
  const votes = firsts(result).map(([id, name]) => [called.get(id) || id, name]);
  return { slug: q.slug, text: q.text, kind: kindOf(q), asked, services: trials.size, list, ...(votes.length > 1 ? { votes } : {}) };
}

export function kindOf(q) {
  const c = (q.categories || []).join(' ') + ' ' + (q.topic || '') + ' ' + q.slug;
  if (/korean/.test(c)) return 'korean';
  if (/chinese/.test(c)) return 'chinese';
  if (/japanese/.test(c)) return 'japanese';
  if (/western/.test(c)) return 'western';
  return 'any';
}
