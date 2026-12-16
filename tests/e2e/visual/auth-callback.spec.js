const { test, expect } = require('./fixtures.js');

for (const mode of ['login', 'register']) {
  test(`${mode} callback expiry waits for an explicit same-mode retry`, async ({ page, router }) => {
    await page.addInitScript((authMode) => {
      localStorage.setItem('i18nextLng', 'en');
      localStorage.setItem('myvanitys_analytics_consent', 'denied');
      sessionStorage.setItem('myvanitys_oauth_mode', authMode);
    }, mode);

    let callbackCalls = 0;
    let startCalls = 0;
    router.post(mode === 'login' ? '/auth/google' : '/auth/register', (_params, { request }) => {
      callbackCalls += 1;
      const body = request.postDataJSON();
      expect(body.state).toBe('callback-state');
      expect(mode === 'login' ? body.code : body.authCode).toBe('callback-code');
      return { status: 400, body: {} };
    });
    await page.route('**/auth/oauth/start?mode=*', async (route) => {
      startCalls += 1;
      expect(new URL(route.request().url()).searchParams.get('mode')).toBe(mode);
      await route.fulfill({ contentType: 'text/html', body: 'OAuth start requested' });
    });

    await page.goto('/callback?code=callback-code&state=callback-state');

    const retry = page.getByRole('button', { name: 'Try again', exact: true });
    await expect(retry).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sign-in session expired' })).toBeVisible();
    await expect(page).toHaveURL(/\/callback$/);
    expect(await page.evaluate(() => sessionStorage.getItem('myvanitys_oauth_mode'))).toBeNull();
    expect(callbackCalls).toBe(1);
    expect(startCalls).toBe(0);

    await retry.focus();
    await expect(retry).toBeFocused();
    const [request] = await Promise.all([
      page.waitForRequest(`**/auth/oauth/start?mode=${mode}`),
      page.keyboard.press('Enter'),
    ]);
    expect(request.method()).toBe('GET');
    await expect(page.getByText('OAuth start requested')).toBeVisible();
    expect(startCalls).toBe(1);
  });
}