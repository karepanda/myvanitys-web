const { test, expect } = require('./fixtures.js');
const { injectAuth } = require('./fixtures/auth.js');
const { pageResponse, USER_PRODUCTS } = require('./fixtures/catalog.js');
const { openExplore } = require('./helpers.js');

test('Explore reports a rate-limited catalog request', async ({ page, router }) => {
  await injectAuth(page);
  router.get('/users/:userId/products', () => ({
    status: 200,
    body: pageResponse(USER_PRODUCTS),
  }));
  router.get('/products', () => ({
    status: 429,
    body: { detail: 'Rate limit exceeded' },
  }));

  await openExplore(page);

  await expect(
    page.getByText('Too many requests. Please wait a moment and try again.')
  ).toBeVisible();
});
