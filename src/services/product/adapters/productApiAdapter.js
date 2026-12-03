// services/product/adapters/productApiAdapter.js
import { apiUtils } from '../../../utils/apiUtils';

const API_URL = import.meta.env.VITE_API_URL;

const parseRetryAfter = (response) => {
	const header = response.headers?.get?.('Retry-After');
	if (!header) return null;

	const seconds = Number(header);
	if (Number.isFinite(seconds) && seconds >= 0) {
		return Math.ceil(seconds);
	}

	const date = Date.parse(header);
	if (!Number.isNaN(date)) {
		return Math.max(0, Math.ceil((date - Date.now()) / 1000));
	}

	return null;
};

/**
 * Adapter to connect to the product API
 * Handles HTTP communication and basic error handling
 */
export const productApiAdapter = {

	get: async (endpoint, token, errorHandler) => {
		try {
			const response = await fetch(`${API_URL}${endpoint}`, {
				method: 'GET',
				headers: apiUtils.getCommonHeaders(token),
			});

			return await handleResponse(response, errorHandler, 'fetch', false, token);
		} catch (error) {
			return handleError(error, errorHandler);
		}
	},

	post: async (endpoint, data, token, errorHandler) => {
		try {
			const response = await fetch(`${API_URL}${endpoint}`, {
				method: 'POST',
				headers: apiUtils.getCommonHeaders(token),
				body: JSON.stringify(data),
			});

			return await handleResponse(response, errorHandler, 'creation', false, token);
		} catch (error) {
			return handleError(error, errorHandler);
		}
	},

	put: async (endpoint, data, token, errorHandler) => {
		try {
			const response = await fetch(`${API_URL}${endpoint}`, {
				method: 'PUT',
				headers: apiUtils.getCommonHeaders(token),
				body: JSON.stringify(data),
			});

			return await handleResponse(response, errorHandler, 'update', false, token);
		} catch (error) {
			return handleError(error, errorHandler);
		}
	},

	delete: async (endpoint, token, errorHandler) => {
		try {
			const response = await fetch(`${API_URL}${endpoint}`, {
				method: 'DELETE',
				headers: apiUtils.getCommonHeaders(token),
			});

			return await handleResponse(response, errorHandler, 'deletion', true, token);
		} catch (error) {
			return handleError(error, errorHandler);
		}
	},
};

// Private auxiliary functions
const handleResponse = async (
	response,
	errorHandler,
	operation,
	returnBooleanOnSuccess = false,
	token = null
) => {
	if (!response.ok) {
		const errorText = await response.text().catch(() => '');
		const retryAfter = parseRetryAfter(response);

		if (errorHandler) {
			if (retryAfter === null) {
				errorHandler.handleApiError('product', response.status, errorText, token);
			} else {
				errorHandler.handleApiError(
					'product',
					response.status,
					errorText,
					token,
					retryAfter
				);
			}
		}

		console.error(`Product ${operation} error: ${response.status}`);
		return returnBooleanOnSuccess ? false : null;
	}

	if (returnBooleanOnSuccess) {
		return true;
	}

	// For answers without content
	if (response.status === 204) {
		return true;
	}

	try {
		return await response.json();
	} catch (error) {
		console.error(`Error parsing JSON response: ${error}`);
		return null;
	}
};

const handleError = (error, errorHandler) => {
	console.error('API operation error:', error);

	if (errorHandler) {
		if (!navigator.onLine) {
			errorHandler.showNetworkError();
		} else {
			errorHandler.showGenericError();
		}
	}

	return null;
};
