const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getStatus } = require('../src/lib/update');
const { lookupProducts } = require('../src/lib/productLookup');
const { refreshLiveRates } = require('../src/lib/fx');

test('without ALLOW_INTERNET nothing goes online', async () => {
  delete process.env.ALLOW_INTERNET;
  const calls = [];
  const realFetch = global.fetch;
  global.fetch = async (url) => (calls.push(String(url)), Promise.reject(new Error('network used')));
  try {
    const st = await getStatus({ force: true });
    assert.equal(st.updateAvailable, false);
    assert.match(st.checkError, /turned off/);
    await assert.rejects(refreshLiveRates('PKR'), (e) => e.status === 503);
    await assert.rejects(lookupProducts('elbow'), (e) => e.status === 503);
  } finally {
    global.fetch = realFetch;
  }
  assert.deepEqual(calls, []);
});
