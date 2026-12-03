/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ErrorHandler } from '../../utils/errorHandler';
import i18n from '../../i18n/config';

describe('ErrorHandler session invalidation', () => {
	let setShowPopup;
	let setMessage;
	let setTitle;
	let setType;
	let onSessionExpired;
	let handler;

	beforeEach(() => {
		setShowPopup = vi.fn();
		setMessage = vi.fn();
		setTitle = vi.fn();
		setType = vi.fn();
		onSessionExpired = vi.fn();
		handler = new ErrorHandler(setShowPopup, setMessage, setTitle, setType);
		handler.setSessionExpiredHandler(onSessionExpired);
	});

	it('invokes the session-expired callback with the token on an authenticated 401', () => {
		handler.handleApiError('product', 401, '{}', 'token-A');

		expect(onSessionExpired).toHaveBeenCalledTimes(1);
		expect(onSessionExpired).toHaveBeenCalledWith('token-A');
	});

	it('does not invoke the callback for a 401 without a token', () => {
		handler.handleApiError('product', 401, '{}');

		expect(onSessionExpired).not.toHaveBeenCalled();
	});

	it('does not invoke the callback for a 401 without a registered handler', () => {
		const unbound = new ErrorHandler(setShowPopup, setMessage, setTitle, setType);
		unbound.handleApiError('product', 401, '{}', 'token-A');

		expect(onSessionExpired).not.toHaveBeenCalled();
	});

	it('does not invoke the callback for non-401 statuses even with a token', () => {
		handler.handleApiError('product', 500, '{}', 'token-A');

		expect(onSessionExpired).not.toHaveBeenCalled();
	});

	it('deduplicates two concurrent 401s for the same token into one invalidation', () => {
		handler.handleApiError('product', 401, '{}', 'token-A');
		handler.handleApiError('product', 401, '{}', 'token-A');

		expect(onSessionExpired).toHaveBeenCalledTimes(1);
	});

	it('invalidates again when a different token expires', () => {
		handler.handleApiError('product', 401, '{}', 'token-A');
		handler.handleApiError('product', 401, '{}', 'token-B');

		expect(onSessionExpired).toHaveBeenCalledTimes(2);
		expect(onSessionExpired).toHaveBeenNthCalledWith(2, 'token-B');
	});

	it('resets the dedup so a reused token can invalidate a new session', () => {
		handler.handleApiError('product', 401, '{}', 'token-A');
		expect(onSessionExpired).toHaveBeenCalledTimes(1);

		handler.resetSessionInvalidation();
		handler.handleApiError('product', 401, '{}', 'token-A');

		expect(onSessionExpired).toHaveBeenCalledTimes(2);
	});

	it('still shows the session-expired message on an authenticated 401', () => {
		handler.handleApiError('product', 401, '{}', 'token-A');

		expect(setMessage).toHaveBeenCalled();
		expect(setTitle).toHaveBeenCalled();
		expect(setType).toHaveBeenCalled();
		expect(setShowPopup).toHaveBeenCalledWith(true);
	});
});

describe('ErrorHandler rate limiting', () => {
	beforeEach(async () => {
		await i18n.changeLanguage('en');
	});

	afterEach(async () => {
		await i18n.changeLanguage('es');
	});

	it('shows a retry-later message for product 429 responses', () => {
		const setShowPopup = vi.fn();
		const setMessage = vi.fn();
		const setTitle = vi.fn();
		const setType = vi.fn();
		const handler = new ErrorHandler(
			setShowPopup,
			setMessage,
			setTitle,
			setType
		);

		handler.handleApiError(
			'product',
			429,
			'{"detail":"Rate limit exceeded"}',
			'token-A'
		);

		expect(setMessage).toHaveBeenCalledWith(
			'Too many requests. Please wait a moment and try again.'
		);
		expect(setTitle).toHaveBeenCalledWith('Too Many Requests');
		expect(setType).toHaveBeenCalledWith('warning');
		expect(setShowPopup).toHaveBeenCalledWith(true);
	});

	it('includes Retry-After seconds in the 429 message', () => {
		const setShowPopup = vi.fn();
		const setMessage = vi.fn();
		const setTitle = vi.fn();
		const setType = vi.fn();
		const handler = new ErrorHandler(
			setShowPopup,
			setMessage,
			setTitle,
			setType
		);

		handler.handleApiError('product', 429, '{}', 'token-A', 20);

		expect(setMessage).toHaveBeenCalledWith(
			'Too many requests. Please try again in 20 seconds.'
		);
	});
});
