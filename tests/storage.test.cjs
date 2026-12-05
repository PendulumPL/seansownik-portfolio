const test = require('node:test');
const assert = require('node:assert/strict');
const { createLibraryStorage, STORAGE_KEY } = require('../src/library-storage');

function fake(saved, readFailure = false) {
  const writes = [];
  return { writes, async getItem() { if (readFailure) throw new Error('read failed'); return saved; }, async setItem(key, value) { writes.push([key, value]); saved = value; }, value() { return saved; } };
}
const item = { id: 'old', title: 'Zazolc gesla jazn', rating: 6.5, note: 'Keep me', status: 'watched' };

test('loading and backgrounding never write an empty list', async () => {
  const backend = fake(JSON.stringify([item]));
  const library = createLibraryStorage(backend);
  await library.flush();
  await assert.rejects(library.save([]));
  assert.deepEqual(await library.load(), [item]);
  await library.flush();
  assert.equal(backend.writes.length, 0);
});
test('background during a delayed read preserves all old data', async () => {
  let finishRead;
  const writes = [];
  const library = createLibraryStorage({ getItem: () => new Promise(r => { finishRead = r; }), async setItem(...args) { writes.push(args); } });
  const loading = library.load();
  await library.flush();
  await assert.rejects(library.save([]));
  finishRead(JSON.stringify([item]));
  assert.deepEqual(await loading, [item]);
  assert.equal(writes.length, 0);
});
for (const payload of ['not JSON', '{}', '[null]', '[{"title":3}]']) {
  test(`invalid data is left untouched: ${payload}`, async () => {
    const backend = fake(payload);
    const library = createLibraryStorage(backend);
    await assert.rejects(library.load());
    await library.flush();
    await assert.rejects(library.save([]));
    assert.equal(backend.value(), payload);
    assert.equal(backend.writes.length, 0);
  });
}
test('a temporary read error never deletes stored data and can be retried', async () => {
  const backend = fake(JSON.stringify([item]));
  const original = backend.getItem;
  backend.getItem = async () => { throw new Error('temporary read error'); };
  const library = createLibraryStorage(backend);
  await assert.rejects(library.load());
  await library.flush();
  assert.equal(backend.writes.length, 0);
  backend.getItem = original;
  assert.deepEqual(await library.load(), [item]);
});
test('1000 records preserve every title, note, half-rating and unknown field', async () => {
  const records = Array.from({ length: 1000 }, (_, id) => ({ ...item, id, title: `Title ${id}`, note: `Note ${id}`, oldExtraField: { keep: true } }));
  const backend = fake(JSON.stringify(records));
  const library = createLibraryStorage(backend);
  assert.deepEqual(await library.load(), records);
  await library.flush();
  assert.equal(backend.writes.length, 0);
  await library.save([...records, { ...item, id: 'new' }]);
  assert.deepEqual(JSON.parse(backend.value()).slice(0, 1000), records);
});
test('rapid writes stay ordered; a failed write can be retried', async () => {
  const backend = fake(JSON.stringify([item]));
  const library = createLibraryStorage(backend);
  await library.load();
  const setItem = backend.setItem;
  let fail = true;
  backend.setItem = async (...args) => { if (fail) { fail = false; throw new Error('disk full'); } return setItem(...args); };
  const first = library.save([{ ...item, note: 'first' }]);
  const second = library.save([{ ...item, note: 'second' }]);
  await assert.rejects(first);
  await second;
  assert.equal(JSON.parse(backend.value())[0].note, 'second');
  assert.equal(backend.writes[0][0], STORAGE_KEY);
  await library.save([]);
  assert.deepEqual(JSON.parse(backend.value()), []);
});
