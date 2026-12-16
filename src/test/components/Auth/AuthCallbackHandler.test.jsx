/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { VanitysContext } from '../../../context';
import { AuthCallbackHandler } from '../../../components/Auth/AuthCallbackHandler';
import { authService } from '../../../services/auth/authService';
import en from '../../../locales/en/auth.json';
import es from '../../../locales/es/auth.json';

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

const i18n = createInstance();
i18n.init({ lng: 'en', fallbackLng: 'en', resources: { en: { auth: en }, es: { auth: es } } });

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

const renderCallback = (search = '?code=code-123&state=state-abc') => {
	window.history.pushState({}, '', '/callback' + search);
	return render(
		<MemoryRouter initialEntries={['/callback' + search]}>
			<I18nextProvider i18n={i18n}>
				<VanitysContext.Provider value={contextValue}>
					<TestComponent />
				</VanitysContext.Provider>
			</I18nextProvider>
		</MemoryRouter>
	);
};

describe('AuthCallbackHandler', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		hoisted.mockLoginAuthenticate.mockResolvedValue(null);
		hoisted.mockRegisterRegister.mockResolvedValue(null);
		i18n.changeLanguage('en');
		vi.spyOn(authService, 'initiateGoogleAuth').mockImplementation(() => {});
		sessionStorage.removeItem('myvanitys_oauth_mode');
		vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		sessionStorage.removeItem('myvanitys_oauth_mode');
		window.history.replaceState({}, '', '/');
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
		expect(window.location.search).toBe('');
		expect(sessionStorage.getItem('myvanitys_oauth_mode')).toBeNull();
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
		expect(window.location.search).toBe('');
	});

	it('reads callback credentials before clearing the real URL, and clears before services or analytics', async () => {
		sessionStorage.setItem('myvanitys_oauth_mode', 'login');
		hoisted.mockLoginAuthenticate.mockImplementationOnce(async (code, state) => {
			expect(code).toBe('abc');
			expect(state).toBe('xyz');
			expect(window.location.search).toBe('');
			return { token: 'tok', userId: 'u1' };
		});
		hoisted.mockTrackEvent.mockImplementationOnce(() => {
			expect(window.location.search).toBe('');
		});

		renderCallback('?code=abc&state=xyz');

		await vi.waitFor(() => expect(hoisted.mockTrackEvent).toHaveBeenCalledWith('login', { method: 'google' }));
		expect(hoisted.mockLoginAuthenticate).toHaveBeenCalledWith('abc', 'xyz', errorHandler);
		expect(window.location.pathname).toBe('/callback');
		expect(window.location.search).toBe('');
	});

	it.each(['login', 'register'])('%s session expiry waits for retry and preserves mode', async (mode) => {
		sessionStorage.setItem('myvanitys_oauth_mode', mode);
		const service = mode === 'login' ? hoisted.mockLoginAuthenticate : hoisted.mockRegisterRegister;
		service.mockResolvedValueOnce({ restartRequired: true });

		renderCallback();

		const retry = await screen.findByRole('button', { name: 'Try again' });
		expect(screen.getByText(en.callback.sessionExpiredDescription)).toBeInTheDocument();
		expect(sessionStorage.getItem('myvanitys_oauth_mode')).toBeNull();
		expect(authService.initiateGoogleAuth).not.toHaveBeenCalled();
		expect(errorHandler.showGenericError).not.toHaveBeenCalled();
		expect(hoisted.mockTrackEvent).not.toHaveBeenCalled();
		expect(window.location.search).toBe('');

		fireEvent.click(retry);

		expect(authService.initiateGoogleAuth).toHaveBeenCalledExactlyOnceWith(mode);
	});

	it('localizes session expiry in Spanish', async () => {
		await i18n.changeLanguage('es');
		sessionStorage.setItem('myvanitys_oauth_mode', 'login');
		hoisted.mockLoginAuthenticate.mockResolvedValueOnce({ restartRequired: true });

		renderCallback();

		expect(await screen.findByRole('button', { name: 'Intentar de nuevo' })).toBeInTheDocument();
		expect(screen.getByText(es.callback.sessionExpiredDescription)).toBeInTheDocument();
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
