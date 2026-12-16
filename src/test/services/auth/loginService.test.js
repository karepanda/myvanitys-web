/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { loginService } from '../../../services/auth/loginService';

const httpResponse = (status, body = '') => ({
	ok: status >= 200 && status < 300,
	status,
	text: vi.fn().mockResolvedValue(body),
});

describe('loginService.authenticate', () => {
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
		vi.spyOn(console, 'error').mockImplementation(() => {});
		import.meta.env.VITE_API_URL =
			'https://api.myvanitys.com/myvanitys/api/v1';
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it('signals requiresRegistration when /auth/google returns 401 (no account)', async () => {
		fetchMock.mockResolvedValue(httpResponse(401, '{}'));

		const result = await loginService.authenticate('code-123', 'state-abc', errorHandler);

		expect(result).toEqual({ requiresRegistration: true });
		expect(errorHandler.handleApiError).not.toHaveBeenCalled();
		expect(fetchMock).toHaveBeenCalledWith(
			expect.stringContaining('/auth/google'),
			expect.objectContaining({
				method: 'POST',
				credentials: 'include',
				body: JSON.stringify({ code: 'code-123', state: 'state-abc' }),
			})
		);
		const headers = fetchMock.mock.calls[0][1].headers;
		expect(headers['Authorization']).toBeUndefined();
	});

	it('routes other failures through the error handler and returns null', async () => {
		fetchMock.mockResolvedValue(httpResponse(500, '{}'));

		const result = await loginService.authenticate('code-123', 'state-abc', errorHandler);

		expect(result).toBeNull();
		expect(errorHandler.handleApiError).toHaveBeenCalledWith('auth', 500, '{}');
	});

	it('sends no Authorization header and includes credentials on success', async () => {
		fetchMock.mockResolvedValue(
			httpResponse(200, JSON.stringify({ token: 'tok', userId: 'u1', email: 'e@x.com' }))
		);

		const result = await loginService.authenticate('code-123', 'state-abc', errorHandler);

		expect(result.token).toBe('tok');
		const opts = fetchMock.mock.calls[0][1];
		expect(opts.credentials).toBe('include');
		expect(opts.headers['Authorization']).toBeUndefined();
	});

	it('returns only restartRequired on 400 without displaying service-owned copy', async () => {
		fetchMock.mockResolvedValue(httpResponse(400, '{}'));

		const result = await loginService.authenticate('code-123', 'state-abc', errorHandler);

		expect(result).toEqual({ restartRequired: true });
		expect(errorHandler.showErrorMessage).not.toHaveBeenCalled();
		expect(errorHandler.showGenericError).not.toHaveBeenCalled();
		expect(errorHandler.handleApiError).not.toHaveBeenCalled();
	});

	it('returns null with generic error when code or state is missing', async () => {
		const result = await loginService.authenticate(undefined, 'state-abc', errorHandler);

		expect(result).toBeNull();
		expect(errorHandler.showGenericError).toHaveBeenCalled();
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
