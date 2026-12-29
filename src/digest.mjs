// GenRank 응답 하나(질문 하나)를 통지서에 쓸 작은 자료로 줄인다.
// 답변 글은 저장하지 않는다. 낱말이 나온 답변의 수만 센다.

export const WORDS = {
  wait: ['웨이팅', '대기', '줄을 서', '줄 서'],
  book: ['예약'],
  room: ['룸', '개별실', '프라이빗'],
  group: ['단체', '회식', '대규모', '넓은'],
  park: ['주차', '발렛'],
  price: ['가격대', '비싼', '고가', '가격이 높', '가성비']
};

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
      if (!about) continue;
      for (const [k, ws] of Object.entries(WORDS)) if (ws.some((w) => about.includes(w))) it.words[k] = (it.words[k] || 0) + 1;
    }
  }
  return { slug: q.slug, text: q.text, kind: kindOf(q), asked, services: trials.size, list };
}

export function kindOf(q) {
  const c = (q.categories || []).join(' ') + ' ' + (q.topic || '') + ' ' + q.slug;
  if (/korean/.test(c)) return 'korean';
  if (/chinese/.test(c)) return 'chinese';
  if (/japanese/.test(c)) return 'japanese';
  if (/western/.test(c)) return 'western';
  return 'any';
}
