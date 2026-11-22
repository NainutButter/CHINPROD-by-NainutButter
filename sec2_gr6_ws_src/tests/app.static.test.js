const assert = require('node:assert/strict');
const test = require('node:test');
const session = require('express-session');
const { createApp } = require('../src/app');

test('Express serves frontend pages and product images from the separated source folder', async (t) => {
  const app = createApp({
    pool: {},
    sessionStore: new session.MemoryStore(),
    config: {
      environment: 'test',
      session: {
        cookieName: 'chinprod.test.sid',
        secret: 'test-session-secret-with-at-least-32-characters',
        maxAgeMs: 60_000
      },
      auth: { defaultAdminAccountId: 1 }
    }
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const page = await fetch(`${baseUrl}/chinprod_page/home.html`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type'), /text\/html/);

  const image = await fetch(
    `${baseUrl}/product-images/bracelets/double-chain-bracelet-sliver/01.webp`
  );
  assert.equal(image.status, 200);
  assert.match(image.headers.get('content-type'), /image\/webp/);

  for (const route of [
    '/ChinProd-Admin/product-management.html',
    '/ChinProd-Admin/admin-management.html',
    '/ChinProd-Admin/member-management.html'
  ]) {
    const response = await fetch(`${baseUrl}${route}`);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.doesNotMatch(html, />\s*Dashboard\s*</, route);
    assert.doesNotMatch(html, />\s*Settings\s*</, route);
  }

  const productDetail = await fetch(`${baseUrl}/chinprod_product_checkout/product-detail.html`);
  assert.match(await productDetail.text(), /id="productColorSelector"/);
});
