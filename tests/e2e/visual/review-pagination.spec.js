const { test, expect } = require('./fixtures.js');
const { injectAuth } = require('./fixtures/auth.js');
const { registerProductMocks } = require('./fixtures/catalog.js');
const { openExplore, waitForProductCard } = require('./helpers.js');

const FIRST_PAGE = [
  {
    id: 'visual-review-1001',
    rating: 5,
    comment: 'First page review',
    createdAt: '2026-08-01T00:00:00.000Z',
  },
];

const SECOND_PAGE = [
  {
    id: 'visual-review-1002',
    rating: 4,
    comment: 'Second page review',
    createdAt: '2026-08-02T00:00:00.000Z',
  },
];

const totalElements = FIRST_PAGE.length + SECOND_PAGE.length;

function registerReviewPages(router, { failSecondPage = false } = {}) {
  router.get('/products/:productId/reviews', (params, { url }) => {
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);

    if (page > 0 && failSecondPage) {
      return {
        status: 429,
        body: { detail: 'Rate limit exceeded' },
      };
    }

    const content = page === 0 ? FIRST_PAGE : SECOND_PAGE;

    return {
      status: 200,
      body: {
        content,
        page,
        size,
        totalElements,
        totalPages: 2,
      },
    };
  });
}

async function openProductDetails(page) {
  await openExplore(page);
  await waitForProductCard(page, 'Dewy Cream Blush');
  await page
    .getByRole('button', { name: 'Open details for Dewy Cream Blush' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Dewy Cream Blush', level: 1 })
  ).toBeVisible();
}

test('Product details loads the next page of reviews', async ({
  page,
  router,
}) => {
  await injectAuth(page);
  registerReviewPages(router);
  registerProductMocks(router);

  await openProductDetails(page);

  await expect(page.getByText('First page review')).toBeVisible();
  await expect(page.getByText('1 of 2 reviews')).toBeVisible();

  await page.getByRole('button', { name: 'Show more reviews' }).click();

  await expect(page.getByText('Second page review')).toBeVisible();
  await expect(page.getByText('First page review')).toBeVisible();
  await expect(page.getByText('2 of 2 reviews')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Show more reviews' })
  ).not.toBeVisible();
});

test('Product details keeps the first page when the next page is rate limited', async ({
  page,
  router,
}) => {
  await injectAuth(page);
  registerReviewPages(router, { failSecondPage: true });
  registerProductMocks(router);

  await openProductDetails(page);

  await expect(page.getByText('First page review')).toBeVisible();

  await page.getByRole('button', { name: 'Show more reviews' }).click();

  await expect(
    page
      .getByText('Too many requests. Please wait a moment and try again.')
      .first()
  ).toBeVisible();
  await expect(page.getByText('First page review')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Try again' }).first()
  ).toBeVisible();
  await expect(page.getByText('Second page review')).not.toBeVisible();
});
