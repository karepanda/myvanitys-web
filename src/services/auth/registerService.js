// services/auth/registerService.js
import { apiUtils } from '../../utils/apiUtils';
import { dateUtils } from '../../utils/dateUtils';

export const registerService = {
  register: async (authCode, state, errorHandler) => {
    const API_URL = import.meta.env.VITE_API_URL;

    try {
      if (!authCode || !state) {
        if (errorHandler) {
          errorHandler.showGenericError();
        }
        return null;
      }

      const isoDate = dateUtils.getCurrentUTCISODate();

      const payload = {
        authProvider: 'google',
        authCode,
        state,
        registrationDate: isoDate,
      };

      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...apiUtils.getCommonHeaders(),
        },
        body: JSON.stringify(payload),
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

        if (errorHandler) {
          errorHandler.handleApiError('auth', response.status, errorText);
        }
        return null;
      }

      const userData = await response.text();

      if (!userData) {
        if (errorHandler) {
          errorHandler.handleApiError('auth', 'emptyResponse', 'Server returned empty response');
        }
        return null;
      }

      let parsedUserData;
      try {
        parsedUserData = JSON.parse(userData);
      } catch {
        if (errorHandler) {
          errorHandler.handleApiError('auth', 'parseError', 'Invalid JSON response');
        }
        return null;
      }

      if (!parsedUserData.userId) {
        if (errorHandler) {
          errorHandler.handleApiError('auth', 'noUserId', 'User ID not returned');
        }
        return null;
      }

      const registrationResult = {
        userId: parsedUserData.userId,
        email: parsedUserData.email || null,
        name: parsedUserData.name || null,
        isNewUser: true,
        registrationSuccessful: true,
        requiresLogin: true,
      };

      return registrationResult;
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
