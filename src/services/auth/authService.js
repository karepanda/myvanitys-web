// services/auth/authService.js
import { loginService } from './loginService';
import { registerService } from './registerService';

const OAUTH_MODE_STORAGE_KEY = 'myvanitys_oauth_mode';

export const authService = {
  initiateGoogleAuth: (authMode) => {
    sessionStorage.setItem(OAUTH_MODE_STORAGE_KEY, authMode);
    const apiUrl = import.meta.env.VITE_API_URL;
    window.location.assign(`${apiUrl}/auth/oauth/start?mode=${authMode}`);
  },

  readAndClearAuthMode: () => {
    const mode = sessionStorage.getItem(OAUTH_MODE_STORAGE_KEY);
    sessionStorage.removeItem(OAUTH_MODE_STORAGE_KEY);
    return mode;
  },

  handleAuthentication: async (errorHandler) => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    const error = urlParams.get('error');

    const mode = authService.readAndClearAuthMode();

    if (error || !code || !state) {
      if (errorHandler) {
        errorHandler.showGenericError();
      }
      return null;
    }

    if (!mode) {
      if (errorHandler) {
        errorHandler.showGenericError();
      }
      return null;
    }

    let result = null;

    if (mode === 'register') {
      try {
        result = await registerService.register(code, state, errorHandler);
      } catch {
        result = null;
      }
    } else {
      try {
        result = await loginService.authenticate(code, state, errorHandler);
      } catch {
        result = null;
      }
    }

    return result;
  }
};
