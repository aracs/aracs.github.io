// Run the shipped Edge handler against local PostgreSQL and an archived drand round.
// No network calls, accounts, production credentials, or live draw.
const assert = require('node:assert/strict');
const fs = require('node:fs');

module.exports = async function rehearse(db, operator, b) {
  let handler,
    currentRole = 'organizer',
    beacon = b,
    submitted = 0;
  const deno = {
    env: { get: (name) => (name === 'SUPABASE_URL' ? 'https://local.invalid' : name) },
    serve: (callback) => {
      handler = callback;
    },
  };
  const localFetch = async (url, options = {}) => {
    if (url === 'https://local.invalid/auth/v1/user') return Response.json({ id: operator });
    if (url === 'https://local.invalid/rest/v1/rpc/fairdraw_action') return Response.json(currentRole);
    if (url === 'https://local.invalid/rest/v1/rpc/fairdraw_challenge_info') {
      const resp = await db.query('select public.fairdraw_challenge_info() as data');
      return Response.json(resp.rows[0].data);
    }
    if (
      url ===
      'https://api.drand.sh/52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971/public/' +
        b.round
    ) {
      return beacon ? Response.json(beacon) : new Response(null, { status: 503 });
    }
    if (url === 'https://local.invalid/rest/v1/rpc/fairdraw_finish') {
      assert.equal(options.headers.apikey, 'SUPABASE_SERVICE_ROLE_KEY');
      const params = JSON.parse(options.body);
      submitted++;
      const resp = await db.query('select public.fairdraw_finish($1,$2,$3) as data', [
        params.beacon,
        params.sig,
        params.operator,
      ]);
      return Response.json(resp.rows[0].data);
    }
    throw Error('Unexpected fetch');
  };
  const source = fs
    .readFileSync('supabase/functions/fairdraw-draw/index.js', 'utf8')
    .replace(/^import .*bls12-381';$/m, '');
  // Supply the bundled version of the same Noble verifier used in the Edge runtime.
  new Function('Deno', 'fetch', 'bls', source)(deno, localFetch, {
    verifyShortSignature: globalThis.verifySignature,
  });
  const call = () =>
    handler(
      new Request('https://local.invalid/', {
        method: 'POST',
        headers: { authorization: 'Bearer test-only' },
      }),
    );
  currentRole = 'reviewer';
  assert.equal((await call()).status, 403);
  currentRole = 'organizer';
  for (const invalid of [null, { ...b, round: b.round + 1 }, { ...b, signature: '0'.repeat(96) }]) {
    beacon = invalid;
    assert.equal((await call()).status, 503);
    assert.equal(submitted, 0);
  }
  beacon = b;
  const result = await call();
  assert.equal(result.status, 200);
  assert.equal((await call()).status, 409);
  assert.equal(submitted, 1);
  return result.json();
};
