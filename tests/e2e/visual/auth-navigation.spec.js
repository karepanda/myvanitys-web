const { test, expect } = require('./fixtures.js');
const { injectAuth } = require('./fixtures/auth.js');
const {
  CATEGORIES,
  USER_PRODUCTS,
  makeProduct,
  registerProductMocks,
} = require('./fixtures/catalog.js');
const { registerMyReviewsMocks } = require('./mocks.js');

test('Search and Explore navigate to dashboard modes from My Reviews', async ({
  page,
  router,
}) => {
  await openMyReviews(page, router);

  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\?mode=search$/);
  await expect(
    page.getByRole('heading', { name: 'Search results' })
  ).toBeVisible();

  await page.goto('/my-reviews');
  await expect(
    page.getByRole('heading', { level: 1, name: 'My reviews' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard\?mode=add-products$/);
  await expect(
    page.getByRole('heading', { name: 'Explore products' })
  ).toBeVisible();
});

test('Profile and Add open on My Reviews without navigating', async ({
  page,
  router,
}) => {
  await openMyReviews(page, router);

  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page).toHaveURL(/\/my-reviews$/);
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await page.getByRole('button', { name: 'Close profile' }).click();

  await page.getByRole('button', { name: 'Add product', exact: true }).click();
  await expect(page).toHaveURL(/\/my-reviews$/);
  await expect(
    page.getByRole('heading', { name: 'Create product' })
  ).toBeVisible();
});

test('Profile is unique on home and dashboard and its routes still work', async ({
  page,
  router,
}) => {
  await injectAuth(page);
  registerProductMocks(router);
  registerMyReviewsMocks(router);

  await page.goto('/');
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(1);

  await page.getByRole('button', { name: 'My reviews', exact: true }).click();
  await expect(page).toHaveURL(/\/my-reviews$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'My reviews' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Go to My Vanity’s' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(1);
});

test('Product can be created from My Reviews and appears in My Vanity', async ({
  page,
  router,
}) => {
  await injectAuth(page);
  let userProducts = [...USER_PRODUCTS];
  registerProductMocks(router, { userProducts: () => userProducts });
  registerMyReviewsMocks(router);
  router.post('/products', (_params, { request }) => {
    const data = request.postDataJSON();
    const product = makeProduct({
      id: 'visual-product-created',
      name: data.name,
      brand: data.brand,
      category: CATEGORIES.face,
      colorHex: data.colorHex,
      averageRating: null,
    });
    userProducts = [...userProducts, product];
    return { status: 201, body: product };
  });

  await navigateToMyReviews(page);
  await page.getByRole('button', { name: 'Add product', exact: true }).click();
  await page.getByLabel('Product name').fill('Review-page product');
  await page.getByLabel('Brand', { exact: true }).fill('Review-page brand');
  await page.getByRole('button', { name: 'Face', exact: true }).click();
  await page.getByRole('button', { name: 'Add to My Vanity', exact: true }).click();

  await expect(
    page.getByRole('heading', { name: 'Create product' })
  ).not.toBeVisible();
  const notification = page.locator('.notification');
  await expect(notification).toBeVisible();
  await expect(notification).toHaveCount(1);
  await expect(notification).toContainText('Product has been added to My Vanity’s');

  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Go to My Vanity’s' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole('button', { name: 'Open details for Review-page product' })
  ).toBeVisible();
});

async function openMyReviews(page, router) {
  await injectAuth(page);
  registerProductMocks(router);
  registerMyReviewsMocks(router);
  await navigateToMyReviews(page);
}

async function navigateToMyReviews(page) {
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'My products' })).toBeVisible();
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'My reviews', exact: true }).click();
  await expect(page).toHaveURL(/\/my-reviews$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'My reviews' })
  ).toBeVisible();
}