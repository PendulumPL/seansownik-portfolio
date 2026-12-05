const test = require('node:test');
const assert = require('node:assert/strict');
const { THEME_KEY, DEFAULT_THEME, themes, createThemeStorage } = require('../src/themes');
const { STORAGE_KEY, createLibraryStorage } = require('../src/library-storage');

function fake(initial = {}) {
  const data = new Map(Object.entries(initial));
  const writes = [];
  return { data, writes, async getItem(key) { return data.get(key) ?? null; }, async setItem(key, value) { writes.push([key, value]); data.set(key, value); } };
}

test('all five cinema themes have distinct palettes', () => {
  assert.deepEqual(Object.keys(themes), ['navy', 'plum', 'green', 'red', 'sand']);
  assert.equal(new Set(Object.values(themes).map(t => t.background)).size, 5);
  for (const theme of Object.values(themes)) {
    for (const color of [theme.background, theme.panel, theme.text, theme.warm, theme.accent]) assert.match(color, /^#[0-9A-F]{6}$/);
  }
});

test('old preferences load with compatible palettes without rewriting storage', async () => {
  for (const [saved, theme] of Object.entries({ mist: 'navy', mint: 'green', lavender: 'plum', rose: 'red', sand: 'sand', blue: 'navy' })) {
    const backend = fake({ [THEME_KEY]: saved });
    assert.equal(await createThemeStorage(backend).load(), theme);
    assert.deepEqual(backend.writes, []);
  }
});

test('fresh install loads the default without writing preferences or library', async () => {
  const backend = fake();
  assert.equal(await createThemeStorage(backend).load(), DEFAULT_THEME);
  assert.deepEqual(backend.writes, []);
});

for (const key of Object.keys(themes)) {
  test(`theme ${key} persists across a new storage instance without changing any title`, async () => {
    const items = [{ id: 'old', title: 'Zażółć gęślą jaźń', note: 'Notatka', rating: 6.5, extra: { kept: true } }];
    const original = JSON.stringify(items);
    const backend = fake({ [STORAGE_KEY]: original });
    const library = createLibraryStorage(backend);
    assert.deepEqual(await library.load(), items);
    await createThemeStorage(backend).save(key);
    await library.flush();
    assert.equal(await createThemeStorage(backend).load(), key);
    assert.equal(backend.data.get(STORAGE_KEY), original);
    assert.deepEqual(backend.writes, [[THEME_KEY, key]]);
  });
}

test('unknown and corrupt preferences fall back without replacing stored data', async () => {
  for (const saved of ['old-theme', '__proto__', '{broken', '']) {
    const backend = fake({ [THEME_KEY]: saved });
    assert.equal(await createThemeStorage(backend).load(), DEFAULT_THEME);
    assert.equal(backend.data.get(THEME_KEY), saved);
    assert.deepEqual(backend.writes, []);
  }
});

test('read failure is surfaced and never causes a write', async () => {
  const backend = fake({ [THEME_KEY]: 'rose' });
  backend.getItem = async () => { throw new Error('read failure'); };
  await assert.rejects(createThemeStorage(backend).load());
  assert.equal(backend.data.get(THEME_KEY), 'rose');
  assert.deepEqual(backend.writes, []);
});

test('invalid choices are rejected and a failed save can be retried', async () => {
  const backend = fake({ [THEME_KEY]: 'mint' });
  const preferences = createThemeStorage(backend);
  await assert.rejects(preferences.save('__proto__'));
  const original = backend.setItem;
  backend.setItem = async () => { throw new Error('write failure'); };
  await assert.rejects(preferences.save('navy'));
  assert.equal(backend.data.get(THEME_KEY), 'mint');
  backend.setItem = original;
  await preferences.save('navy');
  assert.equal(await preferences.load(), 'navy');
});

test('rapid changes remain in selection order', async () => {
  const backend = fake();
  const preferences = createThemeStorage(backend);
  await Promise.all(['red', 'sand', 'navy'].map(key => preferences.save(key)));
  assert.deepEqual(backend.writes.map(entry => entry[1]), ['red', 'sand', 'navy']);
  assert.equal(await preferences.load(), 'navy');
});
