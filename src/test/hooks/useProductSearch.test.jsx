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

	it('does not call the API for a query shorter than the minimum length', async () => {
		const { result } = renderHook(() => useProductSearch(), { wrapper });

		let success;
		await act(async () => {
			success = await result.current.searchProducts('a');
		});

		expect(success).toBe(false);
		expect(productFacade.searchProducts).not.toHaveBeenCalled();
		expect(result.current.searchError).toBe(
			'Search query must be at least 2 characters long'
		);
	});

	it('ignores a stale response when a newer search resolves first', async () => {
		let resolveFirst;
		let resolveSecond;
		productFacade.searchProducts
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveFirst = resolve;
					})
			)
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveSecond = resolve;
					})
			);

		const { result } = renderHook(() => useProductSearch(), { wrapper });

		let firstRequest;
		let secondRequest;

		act(() => {
			firstRequest = result.current.searchProducts('first');
		});
		act(() => {
			secondRequest = result.current.searchProducts('second');
		});

		await act(async () => {
			resolveSecond([{ id: 'second', name: 'Second' }]);
			await secondRequest;
		});

		expect(result.current.searchResults.map((product) => product.id)).toEqual([
			'second',
		]);

		await act(async () => {
			resolveFirst([{ id: 'first', name: 'First' }]);
			await firstRequest;
		});

		expect(result.current.searchResults.map((product) => product.id)).toEqual([
			'second',
		]);
		expect(result.current.isSearching).toBe(false);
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
