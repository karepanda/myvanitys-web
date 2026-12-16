/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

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

});
