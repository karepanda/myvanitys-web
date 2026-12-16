/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { registerService } from '../../../services/auth/registerService';

const httpResponse = (status, body = '') => ({
	ok: status >= 200 && status < 300,
	status,
	text: vi.fn().mockResolvedValue(body),
});

describe('registerService.register', () => {
	let errorHandler;
	let fetchMock;

	beforeEach(() => {
		errorHandler = {
			handleApiError: vi.fn(),
			showNetworkError: vi.fn(),
			showGenericError: vi.fn(),
			showErrorMessage: vi.fn(),
		};
		fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);
		Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
		vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
		import.meta.env.VITE_API_URL =
			'https://api.myvanitys.com/myvanitys/api/v1';
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('calls /auth/register with credentials include and no Authorization header', async () => {
		fetchMock.mockResolvedValue(
			httpResponse(200, JSON.stringify({ userId: 'u1', email: 'e@x.com', name: 'User' }))
		);

		const result = await registerService.register('code-123', 'state-abc', errorHandler);

		expect(result.userId).toBe('u1');
		expect(result.requiresLogin).toBe(true);

		const [url, opts] = fetchMock.mock.calls[0];
		expect(url).toContain('/auth/register');
		expect(opts.credentials).toBe('include');
		expect(opts.headers['Authorization']).toBeUndefined();
		const body = JSON.parse(opts.body);
		expect(body).toEqual({
			authProvider: 'google',
			authCode: 'code-123',
			state: 'state-abc',
			registrationDate: expect.any(String),
		});
	});

	it('returns only restartRequired on 400 without displaying service-owned copy', async () => {
		fetchMock.mockResolvedValue(httpResponse(400, '{}'));

		const result = await registerService.register('code-123', 'state-abc', errorHandler);

		expect(result).toEqual({ restartRequired: true });
		expect(errorHandler.showErrorMessage).not.toHaveBeenCalled();
		expect(errorHandler.showGenericError).not.toHaveBeenCalled();
		expect(errorHandler.handleApiError).not.toHaveBeenCalled();
	});

	it('returns null with generic error when code or state is missing', async () => {
		const result = await registerService.register(undefined, 'state-abc', errorHandler);

		expect(result).toBeNull();
		expect(errorHandler.showGenericError).toHaveBeenCalled();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('does not log environment or payload to console', async () => {
		const logSpy = vi.spyOn(console, 'log');
		fetchMock.mockResolvedValue(httpResponse(200, JSON.stringify({ userId: 'u1' })));

		await registerService.register('code-123', 'state-abc', errorHandler);

		expect(logSpy).not.toHaveBeenCalled();
	});
});
