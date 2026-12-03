const { test, expect } = require('./fixtures.js');

test('Guest product popup asks the user to log in', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('i18nextLng', 'en');
  });

  await page.goto('/tests/e2e/visual/guest-popup.html');

  await expect(page.getByText('Log in to see the reviews')).toBeVisible();
  await expect(
    page.getByText('This product has no reviews available.')
  ).not.toBeVisible();

  await page.getByRole('button', { name: 'Log in' }).click();

  const result = await page.evaluate(() => ({
    login: window.__loginRequested,
    closed: window.__guestPopupClosed,
  }));

  expect(result).toEqual({ login: true, closed: true });
});
