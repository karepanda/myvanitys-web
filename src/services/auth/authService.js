// services/auth/authService.js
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
};
