// services/auth/loginService.js
import { apiUtils } from '../../utils/apiUtils';

export const loginService = {
  authenticate: async (authCode, state, errorHandler) => {
    const API_URL = import.meta.env.VITE_API_URL;

    const authUrl = `${API_URL}/auth/google`;

    try {
      if (!authCode || !state) {
        if (errorHandler) {
          errorHandler.showGenericError();
        }
        return null;
      }

      const response = await fetch(authUrl, {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...apiUtils.getCommonHeaders(),
        },
        body: JSON.stringify({ code: authCode, state }),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');

        if (response.status === 400) {
          if (errorHandler) {
            errorHandler.showErrorMessage(
              'The sign-in session expired. Please try again.',
              'Session Expired',
              'warning'
            );
          }
          return { restartRequired: true };
        }

        // A 401 from POST /auth/google means this Google account is not
        // registered yet. The transaction is already consumed, so do NOT
        // retry with the same code.
        if (response.status === 401) {
          return { requiresRegistration: true };
        }

        if (errorHandler) {
          errorHandler.handleApiError('auth', response.status, errorText);
        }
        return null;
      }

      let userData = null;
      try {
        const responseText = await response.text();
        userData = responseText ? JSON.parse(responseText) : null;
      } catch {
        if (errorHandler) {
          errorHandler.showGenericError();
        }
        return null;
      }

      if (!userData || !userData.token) {
        if (errorHandler) {
          errorHandler.showGenericError();
        }
        return null;
      }

      return userData;
    } catch {
      if (errorHandler) {
        if (!navigator.onLine) {
          errorHandler.showNetworkError();
        } else {
          errorHandler.showGenericError();
        }
      }
      return null;
    }
  }
};
