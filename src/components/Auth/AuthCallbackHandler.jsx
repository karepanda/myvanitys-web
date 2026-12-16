import { useContext, useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { VanitysContext } from '../../context';
import { authService } from '../../services/auth/authService';
import { loginService } from '../../services/auth/loginService';
import { registerService } from '../../services/auth/registerService';
import { getJwtExpiration } from '../../utils/jwt';
import { trackEvent } from '../../services/analytics/googleAnalytics';
import './Auth.css';

const AuthCallbackHandler = ({ redirectTo = '/dashboard' }) => {
	const { t } = useTranslation('auth');
	const {
		updateAuthData,
		errorHandler,
		setShowWelcomePopup,
		setShowModalLogin,
		initiateRegister,
	} = useContext(VanitysContext);

	const [processingAuth, setProcessingAuth] = useState(true);
	const [authMode] = useState(() => sessionStorage.getItem('myvanitys_oauth_mode'));
	const [sessionExpired, setSessionExpired] = useState(false);
	const [requiresRegistration, setRequiresRegistration] = useState(false);
	const [processingMessage, setProcessingMessage] = useState(
		t('callback.processing')
	);
	const hasProcessed = useRef(false);

	const navigate = useNavigate();

	const clearUrlParams = () => {
		if (window.history && window.history.replaceState) {
			window.history.replaceState({}, document.title, window.location.pathname);
		}
	};

	const showGenericErrorAndStop = () => {
		setProcessingAuth(false);
		if (errorHandler) {
			errorHandler.showGenericError();
		}
	};

	useEffect(() => {
		const processAuthCode = async () => {
			if (hasProcessed.current) {
				return;
			}

			hasProcessed.current = true;

			const urlParams = new URLSearchParams(window.location.search);
			const error = urlParams.get('error');
			const code = urlParams.get('code');
			const state = urlParams.get('state');

			clearUrlParams();
			authService.readAndClearAuthMode();

			if (error || !code || !state) {
				showGenericErrorAndStop();
				return;
			}

			const mode = authMode;

			if (!mode) {
				showGenericErrorAndStop();
				return;
			}

			setProcessingMessage(
				mode === 'register'
					? t('callback.creatingAccount')
					: t('callback.loggingIn')
			);

			let result = null;

			if (mode === 'register') {
				result = await registerService.register(code, state, errorHandler);
			} else {
				result = await loginService.authenticate(code, state, errorHandler);
			}

			if (!result) {
				setProcessingAuth(false);
				return;
			}

			if (result.restartRequired) {
				setSessionExpired(true);
				setProcessingAuth(false);
				return;
			}

			if (!mode.startsWith('register') && result.requiresRegistration) {
				setRequiresRegistration(true);
				setProcessingAuth(false);
				return;
			}

			trackEvent(mode === 'register' ? 'sign_up' : 'login', {
				method: 'google',
			});

			if (mode === 'register' && result.requiresLogin) {
				setShowWelcomePopup(true);

				setTimeout(() => {
					setProcessingAuth(false);
					navigate('/');

					setTimeout(() => {
						if (setShowModalLogin) {
							setShowModalLogin(true);
						}
					}, 1500);
				}, 2000);

				return;
			}

			if (!result.token) {
				if (errorHandler) {
					errorHandler.handleApiError(
						'auth',
						'withoutToken',
						'Authentication token missing'
					);
				}
				setProcessingAuth(false);
				return;
			}

			const jwtExp = getJwtExpiration(result.token);
			const authData = {
				token: result.token,
				user: {
					id: result.userId || result.id,
					name: result.name || result.displayName,
					email: result.email,
					profilePicture: result.profilePicture || result.picture,
				},
				isNewUser: result.isNewUser || false,
				expiresAt: jwtExp || Date.now() + 30 * 24 * 60 * 60 * 1000,
			};

			updateAuthData(authData);

			setTimeout(() => {
				setProcessingAuth(false);
				navigate(redirectTo);
			}, 1000);
		};

		processAuthCode();
	}, []);

	if (processingAuth) {
		return (
			<div className='auth-callback'>
				<div className='auth-callback__processing'>
					<p className='auth-callback__brand'>My Vanity’s</p>
					<p className='auth-callback__eyebrow'>{t('callback.eyebrow')}</p>
					<h2>{t('callback.title')}</h2>
					<div className='auth-callback__spinner'></div>
					<p>{processingMessage}</p>
				</div>
			</div>
		);
	}

	if (requiresRegistration) {
		return (
			<div className='auth-callback'>
				<div className='auth-callback__notice'>
					<p className='auth-callback__brand'>My Vanity’s</p>
					<h2>{t('callback.noAccountTitle')}</h2>
					<p>{t('callback.noAccountDescription')}</p>
					<button
						className='auth-callback__button'
						onClick={initiateRegister}
					>
						{t('callback.createAccount')}
					</button>
					<button
						className='auth-callback__button auth-callback__button--secondary'
						onClick={() => navigate('/')}
					>
						{t('callback.backHome')}
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className='auth-callback'>
			<div className='auth-callback__error'>
				<p className='auth-callback__brand'>My Vanity’s</p>
				<h2>{t(sessionExpired ? 'callback.sessionExpiredTitle' : 'callback.errorTitle')}</h2>
				<p>{t(sessionExpired ? 'callback.sessionExpiredDescription' : 'callback.errorDescription')}</p>
				{sessionExpired && (
					<button
						className='auth-callback__button'
						onClick={() => authService.initiateGoogleAuth(authMode)}
					>
						{t('callback.sessionExpiredRetry')}
					</button>
				)}
				<button
					className={`auth-callback__button${sessionExpired ? ' auth-callback__button--secondary' : ''}`}
					onClick={() => navigate('/')}
				>
					{t('callback.backHome')}
				</button>
			</div>
		</div>
	);
};

export { AuthCallbackHandler };
