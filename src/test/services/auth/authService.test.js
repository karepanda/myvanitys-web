/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const hoisted = vi.hoisted(() => ({
	mockLoginAuthenticate: vi.fn().mockResolvedValue({ token: 'tok' }),
	mockRegisterRegister: vi.fn().mockResolvedValue({ userId: 'u1', requiresLogin: true }),
}));

vi.mock('../../../services/auth/loginService', () => ({
	loginService: { authenticate: hoisted.mockLoginAuthenticate },
}));
vi.mock('../../../services/auth/registerService', () => ({
	registerService: { register: hoisted.mockRegisterRegister },
}));

import { authService } from '../../../services/auth/authService';

const originalEnv = import.meta.env;
const STORAGE_KEY = 'myvanitys_oauth_mode';
const originalLocation = window.location;

const mockAssign = vi.fn();

const setLocation = (search, href) => {
	delete window.location;
	Object.defineProperty(window, 'location', {
		value: {
			...originalLocation,
			assign: mockAssign,
			search,
			pathname: '/callback',
			href,
		},
		configurable: true,
		writable: true,
	});
};

describe('authService', () => {
	beforeEach(() => {
		sessionStorage.removeItem(STORAGE_KEY);
		hoisted.mockLoginAuthenticate.mockReset();
		hoisted.mockRegisterRegister.mockReset();
		hoisted.mockLoginAuthenticate.mockResolvedValue({ token: 'tok' });
		hoisted.mockRegisterRegister.mockResolvedValue({ userId: 'u1', requiresLogin: true });
		import.meta.env.VITE_API_URL =
			'https://api.myvanitys.com/myvanitys/api/v1';
		mockAssign.mockClear();
		setLocation('', 'https://www.myvanitys.com/callback');
	});

	afterEach(() => {
		vi.restoreAllMocks();
		try {
			delete window.location;
			Object.defineProperty(window, 'location', {
				value: originalLocation,
				configurable: true,
				writable: true,
			});
		} catch {
			// ignore
		}
		import.meta.env.VITE_API_URL = originalEnv.VITE_API_URL;
		sessionStorage.removeItem(STORAGE_KEY);
	});

	it('initiateGoogleAuth stores the mode and navigates to the start URL', () => {
		authService.initiateGoogleAuth('login');

		expect(sessionStorage.getItem(STORAGE_KEY)).toBe('login');
		expect(mockAssign).toHaveBeenCalledWith(
			'https://api.myvanitys.com/myvanitys/api/v1/auth/oauth/start?mode=login'
		);
	});

	it('initiateGoogleAuth stores register mode and navigates to the start URL', () => {
		authService.initiateGoogleAuth('register');

		expect(sessionStorage.getItem(STORAGE_KEY)).toBe('register');
		expect(mockAssign).toHaveBeenCalledWith(
			'https://api.myvanitys.com/myvanitys/api/v1/auth/oauth/start?mode=register'
		);
	});

	it('readAndClearAuthMode returns the mode and removes it', () => {
		sessionStorage.setItem(STORAGE_KEY, 'register');

		const first = authService.readAndClearAuthMode();
		const second = authService.readAndClearAuthMode();

		expect(first).toBe('register');
		expect(second).toBeNull();
		expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
	});

	it('handleAuthentication with mode=login calls loginService with { code, state }', async () => {
		sessionStorage.setItem(STORAGE_KEY, 'login');
		setLocation(
			'?code=code-123&state=state-abc',
			'https://www.myvanitys.com/callback?code=code-123&state=state-abc'
		);

		const errorHandler = { showGenericError: vi.fn() };
		await authService.handleAuthentication(errorHandler);

		expect(hoisted.mockLoginAuthenticate).toHaveBeenCalledWith(
			'code-123',
			'state-abc',
			errorHandler
		);
		expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
		expect(errorHandler.showGenericError).not.toHaveBeenCalled();
	});

	it('handleAuthentication with mode=register calls registerService with state', async () => {
		sessionStorage.setItem(STORAGE_KEY, 'register');
		setLocation(
			'?code=code-123&state=state-abc',
			'https://www.myvanitys.com/callback?code=code-123&state=state-abc'
		);

		const errorHandler = { showGenericError: vi.fn() };
		await authService.handleAuthentication(errorHandler);

		expect(hoisted.mockRegisterRegister).toHaveBeenCalledWith(
			'code-123',
			'state-abc',
			errorHandler
		);
		expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
	});

	it('shows generic error when mode is missing and makes no API call', async () => {
		setLocation(
			'?code=code-123&state=state-abc',
			'https://www.myvanitys.com/callback?code=code-123&state=state-abc'
		);

		const errorHandler = { showGenericError: vi.fn() };
		const result = await authService.handleAuthentication(errorHandler);

		expect(result).toBeNull();
		expect(errorHandler.showGenericError).toHaveBeenCalled();
		expect(hoisted.mockLoginAuthenticate).not.toHaveBeenCalled();
		expect(hoisted.mockRegisterRegister).not.toHaveBeenCalled();
	});

	it('shows generic error when code or state is missing', async () => {
		sessionStorage.setItem(STORAGE_KEY, 'login');
		setLocation('?code=code-123', 'https://www.myvanitys.com/callback?code=code-123');

		const errorHandler = { showGenericError: vi.fn() };
		const result = await authService.handleAuthentication(errorHandler);

		expect(result).toBeNull();
		expect(errorHandler.showGenericError).toHaveBeenCalled();
		expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
	});

	it('shows generic error when error param is present', async () => {
		sessionStorage.setItem(STORAGE_KEY, 'login');
		setLocation(
			'?error=access_denied&code=code-123&state=state-abc',
			'https://www.myvanitys.com/callback?error=access_denied&code=code-123&state=state-abc'
		);

		const errorHandler = { showGenericError: vi.fn() };
		const result = await authService.handleAuthentication(errorHandler);

		expect(result).toBeNull();
		expect(errorHandler.showGenericError).toHaveBeenCalled();
	});
});
