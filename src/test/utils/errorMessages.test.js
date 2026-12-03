/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';
import i18n from '../../i18n/config';
import { getErrorMessage } from '../../utils/errorMessages';

describe('product API error translations', () => {
	afterEach(async () => {
		await i18n.changeLanguage('es');
	});

	it('maps product 400, 401 and 403 to English messages', async () => {
		await i18n.changeLanguage('en');

		expect(getErrorMessage('product', 400)).toMatchObject({
			title: 'Bad Request',
			translated: true,
		});
		expect(getErrorMessage('product', 401)).toMatchObject({
			title: 'Session Expired',
			translated: true,
		});
		expect(getErrorMessage('product', 403)).toMatchObject({
			title: 'Access Denied',
			translated: true,
		});
	});

	it('uses the generic 429 message when Retry-After is absent', async () => {
		await i18n.changeLanguage('en');

		expect(getErrorMessage('product', 429).message).toBe(
			'Too many requests. Please wait a moment and try again.'
		);
	});

	it('includes Retry-After seconds in the 429 message', async () => {
		await i18n.changeLanguage('en');

		expect(
			getErrorMessage('product', 429, { retryAfter: 12 }).message
		).toBe('Too many requests. Please try again in 12 seconds.');
	});

	it('returns localized product messages in Spanish', async () => {
		await i18n.changeLanguage('es');

		expect(getErrorMessage('product', 429).message).toBe(
			'Demasiadas solicitudes. Espera un momento e inténtalo de nuevo.'
		);
		expect(
			getErrorMessage('product', 429, { retryAfter: 8 }).message
		).toBe(
			'Demasiadas solicitudes. Inténtalo de nuevo en 8 segundos.'
		);
		expect(getErrorMessage('product', 400).title).toBe(
			'Solicitud incorrecta'
		);
	});
});
