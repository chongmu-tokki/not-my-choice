import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { fakeApi, KEY } from './fake-api.mjs';

const run = promisify(execFile);
const go = (script, env) => run(process.execPath, [`scripts/${script}`], { env: { PATH: process.env.PATH, GAP_MS: '0', GENRANK_API_KEY: KEY, NOW: '2027-01-04T01:00:00Z', ...env } });
const json = async (...p) => JSON.parse(await readFile(join(...p), 'utf8'));

test('받아서 페이지까지 만든다', async (t) => {
  const api = await fakeApi({ busyFirst: true }); t.after(api.close);
  const dir = await mkdtemp(join(tmpdir(), 'notice-')); const env = { GENRANK_API: api.url, DATA_DIR: join(dir, 'data'), OUT_DIR: join(dir, 'dist'), SITE_URL: '' };
  const a = await go('fetch.mjs', env); assert.match(a.stdout, /바뀜 true/);
  assert.deepEqual((await json(dir, 'data/meta.json')).regions, [{ slug: 'seoul-gangnam' }, { slug: 'busan' }]);
  const g = await json(dir, 'data/regions/seoul-gangnam.json'); assert.equal(g.sido, '서울'); assert.equal(g.name, '강남'); assert.equal(g.area, '강남구'); assert.equal(g.cafe.list[0].name, '견본커피'); assert.equal(g.qs.length, 3);
  const n = api.log.length; const b = await go('fetch.mjs', env); assert.match(b.stdout, /바뀜 false/); assert.equal(api.log.length, n + 1, '같은 주면 한 번만 묻는다');
  const past = await json(dir, 'data/history.json'); assert.equal(past.week, '2026-12-27'); assert.equal(past.models.a, '견본 AI a');
  assert.deepEqual(past.regions.busan, { '2026-12-13': { a: null, b: '견본네', c: '견본네', d: '견본네', e: '표본 식당', f: '표본 식당' }, '2026-12-20': { a: '견본네', b: '견본네', c: '견본네', d: '견본네', e: '예시집', f: null }, '2026-12-27': { a: '견본네', b: '견본네', c: '견본네', d: '견본네', e: '견본네', f: '견본네' } }, 'AI마다 첫 번째로 댄 이름을 주별로 남긴다'); assert.deepEqual(g.qs[0].votes, [['견본 AI b', '견본네'], ['견본 AI c', '견본네'], ['견본 AI d', '견본네'], ['견본 AI e', '표본 식당'], ['견본 AI f', '표본 식당']]);

  await go('build.mjs', { ...env, SITE_URL: 'https://example.test/notice' });
  const files = await readdir(join(dir, 'dist'), { recursive: true });
  const pages = files.filter((f) => f.endsWith('index.html')); assert.equal(pages.length, 7, '첫 화면, 동네 둘, 음식 둘, 보고서, 규정');
  const titles = new Set();
  for (const p of pages) {
    const h = await readFile(join(dir, 'dist', p), 'utf8');
    titles.add(/<title>(.*?)<\/title>/.exec(h)[1]);
    assert.ok(h.includes('출처: ') && h.includes('GenRank.com') && h.includes('12월 27일 주')); assert.ok(!h.includes(KEY)); assert.ok(!/noindex/.test(h)); if (!/^(report|rule)/.test(p)) assert.ok(h.includes('<strong>견본') && h.includes('측정 12월 27일 주'));
  }
  assert.equal(titles.size, 7, '제목이 서로 다르다');
  const have = new Set(files.map((f) => f.replaceAll('\\', '/')));
  const inner = new Set();
  for (const p of pages) for (const [, u] of (await readFile(join(dir, 'dist', p), 'utf8')).matchAll(/(?:href|src)="\/notice\/([^"#?]*)(?:\?[^"]*)?"/g)) inner.add(u === '' || u.endsWith('/') ? u + 'index.html' : u);
  assert.deepEqual([...inner].filter((u) => !have.has(u)), [], '끊긴 링크가 없다'); assert.ok(inner.has('r/busan/index.html'));
  const v = /app\.mjs\?v=([0-9a-f]{8})/.exec(await readFile(join(dir, 'dist', 'index.html'), 'utf8'))[1]; assert.ok((await readFile(join(dir, 'dist', 'app.mjs'), 'utf8')).includes(`notice.mjs?v=${v}`), '화면 코드가 한 벌이다');
  assert.ok((await readFile(join(dir, 'dist/sitemap.xml'), 'utf8')).includes('https://example.test/notice/r/busan/'));

  const next = await fakeApi({ week: '2027-01-03' }); t.after(next.close); const env2 = { ...env, GENRANK_API: next.url };
  assert.match((await go('fetch.mjs', env2)).stdout, /바뀜 true/); await go('fetch.mjs', { ...env2, FORCE: '1' });
  const h = await json(dir, 'data/regions/seoul-gangnam.json'); assert.equal(h.week, '2027-01-03'); assert.equal(h.prev.week, '2026-12-27', '한 주 전 자료를 옆에 둔다. 같은 주를 다시 받아도 그대로다'); assert.equal(h.prev.qs.length, 3); assert.equal(h.prev.prev, undefined);
});

test('횟수를 다 쓰면 받은 데까지만 새로 쓴다', async (t) => {
  const api = await fakeApi({ quotaAfter: 15 }); t.after(api.close);
  const dir = await mkdtemp(join(tmpdir(), 'notice-')); const env = { GENRANK_API: api.url, DATA_DIR: join(dir, 'data'), SITE_URL: '' };
  const a = await go('fetch.mjs', env); assert.match(a.stdout, /다 썼다/);
  const meta = await json(dir, 'data/meta.json'); assert.equal(meta.partial, true); assert.deepEqual(meta.regions, [{ slug: 'seoul-gangnam' }]);
});

test('떠 있는 사이트의 자료를 다시 쓴다', async (t) => {
  const api = await fakeApi(); t.after(api.close);
  const dir = await mkdtemp(join(tmpdir(), 'notice-')); await go('fetch.mjs', { GENRANK_API: api.url, DATA_DIR: join(dir, 'a'), SITE_URL: '' });
  const site = createServer(async (q, s) => { const f = q.url.replace('/data/', ''); try { s.end(await readFile(join(dir, 'a', /^(meta|history)/.test(f) ? f : `regions/${f}`))); } catch { s.statusCode = 404; s.end(); } });
  await new Promise((r) => site.listen(0, '127.0.0.1', r)); t.after(() => new Promise((r) => site.close(r)));
  const n = api.log.length;
  const b = await go('fetch.mjs', { GENRANK_API: api.url, DATA_DIR: join(dir, 'b'), SITE_URL: `http://127.0.0.1:${site.address().port}` });
  assert.match(b.stdout, /2곳을 가져왔다/); assert.match(b.stdout, /바뀜 false/); assert.equal(api.log.length, n + 1);
  assert.equal((await json(dir, 'b/regions/busan.json')).name, '부산');
});

test('열쇠가 틀리면 멈춘다', async (t) => {
  const api = await fakeApi(); t.after(api.close); const dir = await mkdtemp(join(tmpdir(), 'notice-'));
  await assert.rejects(go('fetch.mjs', { GENRANK_API: api.url, DATA_DIR: join(dir, 'd'), SITE_URL: '', GENRANK_API_KEY: 'grk_wrong' }), /401 UNAUTHORIZED/);
});

test('일요일에는 묻지 않고, 첫 물음부터 막히면 있던 자료로 둔다', async (t) => {
  const api = await fakeApi(); t.after(api.close); const dir = await mkdtemp(join(tmpdir(), 'notice-')); const env = { GENRANK_API: api.url, DATA_DIR: join(dir, 'd'), SITE_URL: '' };
  await go('fetch.mjs', { ...env, NOW: '2027-01-03T03:00:00Z' }); const before = await json(dir, 'd/meta.json'); assert.equal(before.regions.length, 2, '자료가 하나도 없으면 일요일에도 받는다');
  const n = api.log.length; const a = await go('fetch.mjs', { ...env, NOW: '2027-01-03T03:00:00Z' }); assert.match(a.stdout, /묻지 않는다/); assert.match(a.stdout, /바뀜 false/); assert.equal(api.log.length, n);
  const dry = await fakeApi({ quotaAfter: 0 }); t.after(dry.close);
  const b = await go('fetch.mjs', { ...env, GENRANK_API: dry.url, FORCE: '1' }); assert.match(b.stdout, /있던 자료로 둔다/); assert.match(b.stdout, /바뀜 false/); assert.deepEqual(await json(dir, 'd/meta.json'), before);
});
