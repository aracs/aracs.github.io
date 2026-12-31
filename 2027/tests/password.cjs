const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    let writes = 0,
      emails = 0,
      requestUrl,
      limit = true,
      other = false;
    await p.route('**/*', async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (url.origin === 'http://localhost:3000') return route.continue();
      const profile = { id: other ? 'second' : 'first', email: 'local@example.invalid' };
      if (url.pathname === '/auth/v1/user') {
        if (req.method() === 'PUT') {
          assert.equal(req.postDataJSON().password, 'local-example-only');
          writes++;
        }
        return route.fulfill({ json: profile });
      }
      if (url.pathname === '/auth/v1/recover') {
        emails++;
        requestUrl = url.searchParams.get('redirect_to');
        return route.fulfill({
          status: limit ? 429 : 200,
          json: limit ? { msg: 'email rate limit exceeded' } : {},
        });
      }
      return route.abort();
    });
    await p.goto('http://localhost:3000/password.html');
    await p.fill('[name=email]', 'local@example.invalid');
    await p.click('#send');
    await p.getByText(/reached its email limit/).waitFor();
    assert.equal(requestUrl, 'http://localhost:3000/password.html');
    assert.equal(await p.isDisabled('#send'), true);
    limit = false;
    await p.reload();
    await p.fill('[name=email]', 'local@example.invalid');
    await p.click('#send');
    await p.getByText(/If this account exists/).waitFor();
    await p.evaluate(() =>
      localStorage.setItem(
        'fairdraw-auth',
        JSON.stringify({
          access_token: 'local-only',
          refresh_token: 'fake',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { id: 'first', email: 'local@example.invalid' },
        }),
      ),
    );
    await p.reload();
    await p.fill('[name=first]', 'local-example-only');
    await p.fill('[name=second]', 'local-example-wrong');
    await p.click('#save');
    await p.getByText(/do not match/).waitFor();
    assert.equal(writes, 0);
    await p.fill('[name=second]', 'local-example-only');
    await p.click('#save');
    await p.getByText('Password saved').waitFor();
    assert.equal(writes, 1);
    await p.reload();
    await p.fill('[name=first]', 'local-example-only');
    await p.fill('[name=second]', 'local-example-only');
    other = true;
    await p.click('#save');
    await p.getByText(/session changed/).waitFor();
    assert.equal(writes, 1);
    assert.equal(emails, 2);
    await p.click('.lang');
    await p.waitForFunction(() => document.documentElement.dir === 'rtl');
    await p.locator('#save').waitFor();
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log('Password and recovery checks passed with mocked Auth. No remote requests.');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
