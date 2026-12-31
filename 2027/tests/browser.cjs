// Browser integration test with local Postgres and stubbed Auth. No external writes.
// Run after starting a local static server at localhost:3000.
const { chromium } = require('playwright'),
  { PGlite } = require('@electric-sql/pglite');
const assert = require('node:assert/strict'),
  fs = require('fs');
const uuid = (n) => '00000000-0000-4000-8000-00000000000' + n;
(async () => {
  const db = new PGlite();
  const migrations = fs
    .readdirSync('supabase/migrations')
    .filter((n) => n.endsWith('.sql'))
    .sort();
  await db.exec(`create role anon;create role authenticated;create role service_role;
 create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 insert into auth.users select ('00000000-0000-4000-8000-00000000000'||i)::uuid,'test'||i||'@example.invalid',now() from generate_series(1,2)i;`);
  for (const migration of migrations)
    await db.exec(fs.readFileSync('supabase/migrations/' + migration, 'utf8'));
  await db.exec(`insert into fairdraw.first_organizer(email) values ('test1@example.invalid');
 update fairdraw.contest set opens=now()-interval '1 hour',closes=now()+interval '1 day';`);
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });
  try {
    const page = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let staffLink;
    let id = 2,
      confirmationUrl;
    await page.route('**/*', async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (url.origin === 'http://localhost:3000') return route.continue();
      let json;
      if (url.pathname === '/auth/v1/otp') {
        staffLink = req.postDataJSON();
        json = {};
      } else if (url.pathname === '/auth/v1/signup') {
        confirmationUrl = url.searchParams.get('redirect_to');
        json = { id: uuid(id), email: 'test@example.invalid', identities: [] };
      } else if (url.pathname === '/auth/v1/token') {
        json = {
          access_token: 'test',
          refresh_token: 'test',
          expires_in: 3600,
          token_type: 'bearer',
          user: { id: uuid(id), email: 'test@example.invalid' },
        };
      } else if (url.pathname === '/rest/v1/rpc/fairdraw_challenge_info') {
        json = (await db.query('select public.fairdraw_challenge_info() as result')).rows[0].result;
      } else if (url.pathname === '/rest/v1/rpc/fairdraw_action') {
        const { op, payload } = req.postDataJSON();
        await db.exec(`set test.uid='${uuid(id)}'`);
        json = (
          await db.query('select public.fairdraw_action($1,$2) as result', [op, JSON.stringify(payload)])
        ).rows[0].result;
      } else return route.abort();
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(json) });
    });
    const fill = (k, v) => page.fill('[name=' + k + ']', v);
    const login = async () => {
      await fill('email', 'test@example.invalid');
      await fill('password', 'local-only');
      await page.click('#auth button');
    };
    await page.goto('http://localhost:3000/index.html?utm_source=test#overview');
    await page.getByText('Open now').waitFor();
    await page.click('#account');
    await page.click('#mode');
    await fill('email', 'test@example.invalid');
    await fill('password', 'local-only');
    await fill('confirm', 'local-only');
    await page.click('#auth button');
    await page.getByText('Verify your email', { exact: true }).waitFor();
    assert.equal(confirmationUrl, 'http://localhost:3000/');
    await page.keyboard.press('Escape');
    await page.click('#enter');
    await login();
    await fill('name', 'Test Participant');
    await fill('city', 'Algiers');
    await fill('instagram', '@sample');
    await page.click('#entry .primary');
    await fill('title', 'Test Idea');
    await page.selectOption('select', { index: 1 });
    await fill('problem', 'A problem');
    await fill('solution', 'A solution');
    await page.click('#entry .primary');
    for (const c of await page.locator('input[type=checkbox]').all()) await c.check();
    await page.click('#entry .primary');
    await page.getByText('Submitted', { exact: true }).waitFor();
    const number = await page.locator('b[dir=ltr]').innerText();
    await page.goto('http://localhost:3000/staff.html');
    await page.getByText(/A staff account/).waitFor();
    assert.equal(await page.locator('#rows').count(), 0);
    await page.evaluate(() => localStorage.clear());
    id = 1;
    await page.reload();
    await page.click('main .primary');
    await fill('email', 'test1@example.invalid');
    await page.click('#staff-email');
    await page.getByText('Check your email', { exact: true }).waitFor();
    assert.equal(staffLink.create_user, false);
    await page.keyboard.press('Escape');
    await page.click('main .primary');
    await login();
    await page.locator('#dates').waitFor();
    await fill('opens', '2020-01-01T09:05');
    await fill('closes', '2098-12-31T21:30');
    const datesSaved = page.waitForResponse(
      (r) => r.url().endsWith('/rpc/fairdraw_action') && r.request().postDataJSON()?.op === 'dates',
    );
    await page.click('#dates button');
    const times = await (await datesSaved).json();
    assert.equal(Date.parse(times.opens), Date.parse('2020-01-01T08:05:00Z'));
    assert.equal(Date.parse(times.closes), Date.parse('2098-12-31T20:30:00Z'));
    await page.waitForFunction(
      () => document.querySelector('[name=closes]')?.defaultValue === '2098-12-31T21:30',
    );
    await page.click('.entry');
    await page.selectOption('[name=status]', 'eligible');
    await page.click('#review .primary');
    await page.locator('#rows').getByText('Eligible', { exact: true }).waitFor();
    await db.exec("update fairdraw.contest set closes=now()-interval '1 minute'");
    await page.reload();
    await page.click('#publish button');
    await fill('draw_at', '2099-01-01T10:00');
    await page.check('input[type=checkbox]');
    await page.click('#lock button');
    await page.locator('#draw button').waitFor();
    await page.goto('http://localhost:3000/');
    await page.fill('#lookup', number);
    assert.equal(await page.innerText('#numbers'), number);
    assert.deepEqual(errors, []);
    console.log(
      'Passed: signup redirect, entry, participant access, staff login, Algiers schedule, review, list publication, lock, public lookup.',
    );
  } finally {
    await b.close();
    await db.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
