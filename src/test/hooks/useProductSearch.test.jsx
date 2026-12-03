/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import 'react';
import { VanitysContext } from '../../context';
import { useProductSearch } from '../../hooks/useProductSearch';
import { productFacade } from '../../services/product/productFacade';

vi.mock('../../services/product/productFacade', () => ({
	productFacade: {
		searchProducts: vi.fn(),
		searchProductsByCategory: vi.fn(),
	},
}));

vi.mock('../../services/analytics/googleAnalytics', () => ({
	trackEvent: vi.fn(),
}));

const errorHandler = {
	handleApiError: vi.fn(),
	showNetworkError: vi.fn(),
	clearLastError: vi.fn(),
	getLastError: vi.fn(),
};

const wrapper = ({ children }) => (
	<VanitysContext.Provider
		value={{
			apiResponse: { token: 'token-1' },
			authInitialized: true,
			errorHandler,
		}}
	>
		{children}
	</VanitysContext.Provider>
);

describe('useProductSearch empty and error states', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		errorHandler.getLastError.mockReturnValue(null);
		vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	it('treats an empty result as a successful empty search', async () => {
		productFacade.searchProducts.mockResolvedValue([]);

		const { result } = renderHook(() => useProductSearch(), { wrapper });

		await act(async () => {
			await result.current.searchProducts('lip');
		});

		expect(result.current.searchResults).toEqual([]);
		expect(result.current.searchError).toBeNull();
		expect(result.current.hasSearched).toBe(true);
	});

	it('sets a localized error instead of an empty result when the search fails', async () => {
		productFacade.searchProducts.mockRejectedValue(
			new Error('Failed to load page 1')
		);
		errorHandler.getLastError.mockReturnValue({
			message: 'Too many requests. Please try again in 20 seconds.',
		});

		const { result } = renderHook(() => useProductSearch(), { wrapper });

		let success;
		await act(async () => {
			success = await result.current.searchProducts('lip');
		});

		expect(success).toBe(false);
		expect(result.current.searchResults).toEqual([]);
		expect(result.current.searchError).toBe(
			'Too many requests. Please try again in 20 seconds.'
		);
		expect(result.current.hasSearched).toBe(true);
	});
});
