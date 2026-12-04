const { test, expect } = require('./fixtures.js');
const { injectAuth } = require('./fixtures/auth.js');
const { registerProductMocks } = require('./fixtures/catalog.js');
const { registerMyReviewsMocks } = require('./mocks.js');
const { openMyVanity, openProfile, waitForProductCard } = require('./helpers.js');

const FIRST_REVIEW = 'My favorite foundation.';
const SECOND_PAGE_REVIEW = 'The perfect red lip.';

async function openMyReviews(page, router, options = {}) {
  await injectAuth(page);
  registerProductMocks(router);
  registerMyReviewsMocks(router, options);

  await openMyVanity(page);
  await waitForProductCard(page, 'Radiant Silk Foundation');
  await openProfile(page);

  await page.getByRole('button', { name: 'My reviews', exact: true }).click();

  await expect(page).toHaveURL(/\/my-reviews$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'My reviews' })
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back' })).toHaveAttribute(
    'href',
    '/dashboard'
  );
}

test('My reviews renders the first page', async ({ page, router }) => {
  await openMyReviews(page, router);

  await expect(page.getByText(FIRST_REVIEW)).toBeVisible();
  await expect(page.getByText('2 of 4 reviews')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Show more reviews' })
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'No product image available' }).first()
  ).toBeVisible();

  await expect(page).toHaveScreenshot('my-reviews-first-page');
});

test('My reviews appends the second page', async ({ page, router }) => {
  await openMyReviews(page, router);

  await page.getByRole('button', { name: 'Show more reviews' }).click();

  await expect(page.getByText(SECOND_PAGE_REVIEW)).toBeVisible();
  await expect(page.getByText(FIRST_REVIEW)).toBeVisible();
  await expect(page.getByText('4 of 4 reviews')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Show more reviews' })
  ).not.toBeVisible();

  await expect(page).toHaveScreenshot('my-reviews-second-page');
});

test('My reviews renders the empty state', async ({ page, router }) => {
  await openMyReviews(page, router, {
    firstPage: [],
    secondPage: [],
    totalElements: 0,
    totalPages: 0,
  });

  await expect(
    page.getByText(
      'You haven’t written any reviews yet. Reviews appear here after you add them from a product.'
    )
  ).toBeVisible();

  await expect(page).toHaveScreenshot('my-reviews-empty');
});

test('My reviews keeps the first page when the second page is rate limited', async ({
  page,
  router,
}) => {
  await openMyReviews(page, router, {
    secondPageError: {
      status: 429,
      detail: 'Rate limit exceeded',
      retryAfter: true,
    },
  });

  await page.getByRole('button', { name: 'Show more reviews' }).click();

  const rateLimitMessage =
    'Too many requests. Please try again in 30 seconds.';
  await expect(page.getByText(rateLimitMessage).first()).toBeVisible();
  await page.getByRole('button', { name: 'Got it' }).click();

  await expect(page.getByText(FIRST_REVIEW)).toBeVisible();
  await expect(page.getByText('2 of 4 reviews')).toBeVisible();
  await expect(page.getByText(rateLimitMessage)).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Try again' })
  ).toBeVisible();
  await expect(page.getByText(SECOND_PAGE_REVIEW)).not.toBeVisible();

  await expect(page).toHaveScreenshot('my-reviews-load-more-error');
});

test('My reviews shows an error with retry on the first load', async ({
  page,
  router,
}) => {
  await openMyReviews(page, router, {
    firstPageError: {
      status: 500,
      detail: 'Server error',
    },
  });

  const errorMessage =
    'An error occurred on the server while retrieving the products. Please try again later.';
  await expect(page.getByText(errorMessage).first()).toBeVisible();
  await page.getByRole('button', { name: 'Got it' }).click();

  await expect(page.getByText(errorMessage)).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Try again' })
  ).toBeVisible();
  await expect(
    page.getByText(
      'You haven’t written any reviews yet. Reviews appear here after you add them from a product.'
    )
  ).not.toBeVisible();

  await expect(page).toHaveScreenshot('my-reviews-first-load-error');
});
