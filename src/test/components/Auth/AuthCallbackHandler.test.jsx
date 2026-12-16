/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { VanitysContext } from '../../../context';
import { AuthCallbackHandler } from '../../../components/Auth/AuthCallbackHandler';

const hoisted = vi.hoisted(() => ({
	mockLoginAuthenticate: vi.fn().mockResolvedValue(null),
	mockRegisterRegister: vi.fn().mockResolvedValue(null),
	mockTrackEvent: vi.fn(),
}));

vi.mock('../../../services/auth/loginService', () => ({
	loginService: { authenticate: hoisted.mockLoginAuthenticate },
}));
vi.mock('../../../services/auth/registerService', () => ({
	registerService: { register: hoisted.mockRegisterRegister },
}));
vi.mock('../../../services/analytics/googleAnalytics', () => ({
	trackEvent: hoisted.mockTrackEvent,
}));

const originalEnv = import.meta.env;
const originalLocation = window.location;

const errorHandler = {
	showGenericError: vi.fn(),
	handleApiError: vi.fn(),
	showErrorMessage: vi.fn(),
	showNetworkError: vi.fn(),
};

const contextValue = {
	updateAuthData: vi.fn(),
	errorHandler,
	setShowWelcomePopup: vi.fn(),
	setShowModalLogin: vi.fn(),
	initiateRegister: vi.fn(),
};

const TestComponent = () => <AuthCallbackHandler />;

const setLocationSearch = (search) => {
	delete window.location;
	Object.defineProperty(window, 'location', {
		value: {
			...originalLocation,
			search,
			href: `https://www.myvanitys.com/callback${search}`,
			pathname: '/callback',
		},
		configurable: true,
		writable: true,
	});
};

const renderCallback = (search = '?code=code-123&state=state-abc') => {
	setLocationSearch(search);
	return render(
		<MemoryRouter initialEntries={['/callback' + search]}>
			<VanitysContext.Provider value={contextValue}>
				<TestComponent />
			</VanitysContext.Provider>
		</MemoryRouter>
	);
};

describe('AuthCallbackHandler', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		sessionStorage.removeItem('myvanitys_oauth_mode');
		import.meta.env.VITE_API_URL =
			'https://api.myvanitys.com/myvanitys/api/v1';
		vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
		import.meta.env.VITE_API_URL = originalEnv.VITE_API_URL;
		sessionStorage.removeItem('myvanitys_oauth_mode');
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
	});

	it('mode=login calls loginService with { code, state }', async () => {
		sessionStorage.setItem('myvanitys_oauth_mode', 'login');
		hoisted.mockLoginAuthenticate.mockResolvedValue({
			token: 'tok',
			userId: 'u1',
		});

		renderCallback();

		await vi.waitFor(() => expect(hoisted.mockLoginAuthenticate).toHaveBeenCalled());

		const [code, state, handler] = hoisted.mockLoginAuthenticate.mock.calls[0];
		expect(code).toBe('code-123');
		expect(state).toBe('state-abc');
		expect(handler).toBe(errorHandler);
	});

	it('mode=register calls registerService with state', async () => {
		sessionStorage.setItem('myvanitys_oauth_mode', 'register');
		hoisted.mockRegisterRegister.mockResolvedValue({
			userId: 'u1',
			requiresLogin: true,
		});

		renderCallback();

		await vi.waitFor(() => expect(hoisted.mockRegisterRegister).toHaveBeenCalled());

		const [code, state, handler] = hoisted.mockRegisterRegister.mock.calls[0];
		expect(code).toBe('code-123');
		expect(state).toBe('state-abc');
		expect(handler).toBe(errorHandler);
	});

	it('shows generic error and makes no API call when mode is missing', async () => {
		renderCallback();

		await vi.waitFor(() => expect(errorHandler.showGenericError).toHaveBeenCalled());
		expect(hoisted.mockLoginAuthenticate).not.toHaveBeenCalled();
		expect(hoisted.mockRegisterRegister).not.toHaveBeenCalled();
	});

	it('shows generic error and makes no API call when state is missing', async () => {
		sessionStorage.setItem('myvanitys_oauth_mode', 'login');
		renderCallback('?code=code-123');

		await vi.waitFor(() => expect(errorHandler.showGenericError).toHaveBeenCalled());
		expect(hoisted.mockLoginAuthenticate).not.toHaveBeenCalled();
	});

	it('shows generic error when error param is present', async () => {
		sessionStorage.setItem('myvanitys_oauth_mode', 'login');
		renderCallback('?error=access_denied&code=code-123&state=state-abc');

		await vi.waitFor(() => expect(errorHandler.showGenericError).toHaveBeenCalled());
		expect(hoisted.mockLoginAuthenticate).not.toHaveBeenCalled();
	});

	it('does not call console.log with sensitive data', async () => {
		const logSpy = vi.spyOn(console, 'log');
		sessionStorage.setItem('myvanitys_oauth_mode', 'login');
		hoisted.mockLoginAuthenticate.mockResolvedValue({ token: 'tok', userId: 'u1' });

		renderCallback();

		await vi.waitFor(() => expect(hoisted.mockLoginAuthenticate).toHaveBeenCalled());

		const logCalls = logSpy.mock.calls.map((args) => args.join(' '));
		expect(logCalls.some((c) => c.includes('code-123'))).toBe(false);
		expect(logCalls.some((c) => c.includes('state-abc'))).toBe(false);
	});
});
