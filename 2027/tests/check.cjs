// Run locally only, with @electric-sql/pglite available. Never contacts a live project.
const { PGlite } = require('@electric-sql/pglite');
const assert = require('node:assert/strict'),
  fs = require('fs');
const b = require('./quicknet.json');
require('../assets/bls.js');
const verify = new Function(fs.readFileSync('verify.js', 'utf8') + ';return verifyProof')();
async function main() {
  const db = new PGlite();
  const migrations = fs
    .readdirSync('supabase/migrations')
    .filter((n) => n.endsWith('.sql'))
    .sort();
  const id = (n) => '00000000-0000-4000-8000-00000000000' + n;
  await db.exec(`create role anon; create role authenticated; create role service_role;
 create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 insert into auth.users select ('00000000-0000-4000-8000-00000000000'||i)::uuid,'test'||i||'@example.invalid',now() from generate_series(1,4)i;`);
  for (const migration of migrations)
    await db.exec(fs.readFileSync('supabase/migrations/' + migration, 'utf8'));
  await db.exec(
    `insert into fairdraw.staff values('${id(4)}','reviewer'); insert into fairdraw.first_organizer(email) values ('test1@example.invalid');update auth.users set email_confirmed_at=null where id='${id(1)}'`,
  );
  async function as(n) {
    await db.exec(`set role authenticated;set test.uid='${id(n)}'`);
  }
  const act = async (op, payload = {}) =>
    (await db.query('select public.fairdraw_action($1,$2::jsonb) as x', [op, JSON.stringify(payload)]))
      .rows[0].x;
  const info = async () => (await db.query('select public.fairdraw_challenge_info() as x')).rows[0].x;
  const form = {
    name: 'test',
    instagram: 'test',
    city: 'Algiers',
    category: 'app',
    title: 'entry',
    problem: 'a need',
    solution: 'the idea',
    agreed: true,
  };
  await db.exec('set role anon');
  assert.equal((await info()).ids, null);
  await assert.rejects(act('entries'));
  await assert.rejects(db.exec('select * from fairdraw.entries'));
  await assert.rejects(db.exec('select * from fairdraw.first_organizer'));
  await as(1);
  await assert.rejects(act('staff'));
  await db.exec(`reset role; update auth.users set email_confirmed_at=now() where id='${id(1)}'`);
  await as(2);
  assert.equal(await act('staff', { email: 'test1@example.invalid' }), null);
  await assert.rejects(db.exec('select * from fairdraw.first_organizer'));
  await assert.rejects(act('submit', form));
  await assert.rejects(act('entries'));
  await as(1);
  assert.equal(await act('staff'), 'organizer');
  assert.equal(await act('staff'), 'organizer');
  await act('dates', { opens: '2020-01-01', closes: '2099-01-01' });
  await as(2);
  const first = await act('submit', form);
  await assert.rejects(act('submit', form));
  await as(3);
  assert.equal(await act('mine'), null);
  await assert.rejects(act('submit', form));
  const second = await act('submit', { ...form, instagram: 'other' });
  await as(4);
  await assert.rejects(act('dates', { opens: '2020-01-01', closes: '2099-01-01' }));
  for (const e of [first, second]) await act('review', { number: e.number, status: 'eligible' });
  assert.equal((await info()).ids, null);
  await db.exec("reset role;update fairdraw.contest set closes=now()-interval '1 day'");
  await as(1);
  await act('publish');
  assert.equal((await info()).ids.length, 2);
  await assert.rejects(act('lock', { draw_at: '2020-01-01' }));
  const locked = await act('lock', { draw_at: '2099-01-01' });
  await assert.rejects(act('review', { number: first.number, status: 'review' }));
  const finish = () =>
    db.query('select public.fairdraw_finish($1,$2,$3) as proof', [b.round, b.signature, id(1)]);
  await assert.rejects(finish());
  // Replace future timing with a historical public beacon ONLY in this in-memory fixture.
  await db.exec(
    `reset role;update fairdraw.contest set round=${b.round},draw_at=to_timestamp(1722803364),locked_at=to_timestamp(1722800000);set role service_role`,
  );
  const proof = await require('./rehearsal.cjs')(db, id(1), b);
  await assert.rejects(finish());
  assert.equal(proof.list_hash, locked.list_hash);
  assert.equal(proof.randomness, b.randomness);
  await verify(proof, await info());
  await assert.rejects(verify({ ...proof, signature: 'f'.repeat(96) }));
  await assert.rejects(verify({ ...proof, winner: 'changed' }));
  await assert.rejects(verify({ ...proof, ids: proof.ids.slice().reverse() }));
  await db.exec('reset role');
  assert.equal(
    (await db.query("select count(*)::int as n from fairdraw.audit where action='organizer_claimed'"))
      .rows[0].n,
    1,
  );
  await db.exec("delete from fairdraw.staff where role='organizer'");
  await as(1);
  assert.equal(await act('staff'), null);
  await db.close();
  console.log(
    'Passed: roles, privacy, duplicates, review, publication, locking, beacon signature, proof, tampering and repeat draw.',
  );
}
main().catch((e) => {
  console.error(e.message, e.where, e.detail, e.position);
  process.exitCode = 1;
});
