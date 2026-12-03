const { test, expect } = require('./fixtures.js');
const { injectAuth } = require('./fixtures/auth.js');
const {
  pageResponse,
  registerProductMocks,
  USER_PRODUCTS,
} = require('./fixtures/catalog.js');
const {
  openExplore,
  waitForProductCard,
} = require('./helpers.js');

test('Explore reports a rate-limited catalog request', async ({ page, router }) => {
  await injectAuth(page);
  router.get('/users/:userId/products', () => ({
    status: 200,
    body: pageResponse(USER_PRODUCTS),
  }));
  router.get('/products', () => ({
    status: 429,
    body: { detail: 'Rate limit exceeded' },
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'Retry-After',
      'Retry-After': '30',
    },
  }));

  await openExplore(page);

  await expect(
    page
      .getByText('Too many requests. Please try again in 30 seconds.')
      .first()
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Try again' })
  ).toBeVisible();
});

test('Product details reports a rate-limited reviews request', async ({
  page,
  router,
}) => {
  await injectAuth(page);
  router.get('/products/:productId/reviews', () => ({
    status: 429,
    body: { detail: 'Rate limit exceeded' },
  }));
  registerProductMocks(router);

  await openExplore(page);
  await waitForProductCard(page, 'Dewy Cream Blush');
  await page
    .getByRole('button', { name: 'Open details for Dewy Cream Blush' })
    .click();

  await expect(
    page.getByRole('heading', { name: 'Dewy Cream Blush', level: 1 })
  ).toBeVisible();
  await expect(
    page
      .getByText('Too many requests. Please wait a moment and try again.')
      .first()
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Try again' })
  ).toBeVisible();
});
