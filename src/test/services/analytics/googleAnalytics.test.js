// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	ANALYTICS_CONSENT_KEY,
	denyAnalyticsConsent,
	getAnalyticsConsent,
	grantAnalyticsConsent,
	trackEvent,
} from '../../../services/analytics/googleAnalytics';

describe('googleAnalytics', () => {
	beforeEach(() => {
		localStorage.clear();
		delete window.gtag;
	});

	it('does not treat a missing preference as consent', () => {
		expect(getAnalyticsConsent()).toBeNull();
		expect(trackEvent('product_created')).toBe(false);
	});

	it('persists an explicit grant', () => {
		grantAnalyticsConsent();

		expect(localStorage.getItem(ANALYTICS_CONSENT_KEY)).toBe('granted');
		expect(getAnalyticsConsent()).toBe('granted');
	});

	it('persists an explicit rejection', () => {
		denyAnalyticsConsent();

		expect(localStorage.getItem(ANALYTICS_CONSENT_KEY)).toBe('denied');
		expect(getAnalyticsConsent()).toBe('denied');
	});

	it('only sends events after consent has been granted', () => {
		window.gtag = vi.fn();

		expect(trackEvent('product_created')).toBe(false);
		expect(window.gtag).not.toHaveBeenCalled();

		localStorage.setItem(ANALYTICS_CONSENT_KEY, 'granted');
		expect(trackEvent('product_created')).toBe(true);
		expect(window.gtag).toHaveBeenCalledWith(
			'event',
			'product_created',
			{}
		);
	});

	describe('automatic page views', () => {
		beforeEach(() => {
			vi.resetModules();
			vi.stubEnv('VITE_GA_MEASUREMENT_ID', 'G-TEST');
			window.gtag = vi.fn();
			localStorage.setItem(ANALYTICS_CONSENT_KEY, 'granted');
		});

		afterEach(() => {
			vi.unstubAllEnvs();
			window.history.replaceState({}, '', '/');
			document.getElementById('google-analytics-script')?.remove();
			delete window['ga-disable-G-TEST'];
		});

		it.each(['login', 'register'])(
			'excludes OAuth credentials from the automatic %s callback page view',
			async (state) => {
				window.history.replaceState({}, '', `/callback?code=secret-code&state=${state}#secret-fragment`);
				const callbackUrl = window.location.href;
				const { initializeAnalytics } = await import('../../../services/analytics/googleAnalytics');

				expect(initializeAnalytics()).toBe(true);
				expect(window.gtag).toHaveBeenCalledWith('config', 'G-TEST', {
					allow_google_signals: false,
					allow_ad_personalization_signals: false,
					page_location: `${window.location.origin}/callback`,
				});
				expect(window.location.href).toBe(callbackUrl);
			}
		);

		it('preserves automatic page view defaults outside the callback', async () => {
			window.history.replaceState({}, '', '/products?category=face#collection');
			const { initializeAnalytics } = await import('../../../services/analytics/googleAnalytics');

			expect(initializeAnalytics()).toBe(true);
			expect(window.gtag).toHaveBeenCalledWith('config', 'G-TEST', {
				allow_google_signals: false,
				allow_ad_personalization_signals: false,
			});
		});
	});
});
