/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import 'react';
import { VanitysContext } from '../../context';
import { usePublicProducts } from '../../hooks/usePublicProducts';
import { useFetchUserProducts } from '../../hooks/useFetchUserProducts';

const apiResponse = {
	token: 'token-1',
	user: { id: 'user-1' },
};

const createWrapper = (contextValue) => {
	const Wrapper = ({ children }) => (
		<VanitysContext.Provider value={contextValue}>
			{children}
		</VanitysContext.Provider>
	);

	return Wrapper;
};

describe('product load failures', () => {
	beforeEach(() => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		vi.spyOn(console, 'log').mockImplementation(() => {});
		Object.defineProperty(navigator, 'onLine', {
			configurable: true,
			value: true,
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('sets an error in usePublicProducts when a product read returns null', async () => {
		const contextValue = {
			apiResponse,
			authInitialized: true,
			getProducts: vi.fn().mockResolvedValue(null),
			findProductsByUserId: vi.fn().mockResolvedValue([]),
			errorHandler: {
				handleApiError: vi.fn(),
				showNetworkError: vi.fn(),
			},
			publicProductsRefreshTrigger: 0,
			productsRefreshTrigger: 0,
		};

		const { result } = renderHook(() => usePublicProducts(), {
			wrapper: createWrapper(contextValue),
		});

		await waitFor(() => {
			expect(result.current.loading).toBe(false);
		});

		expect(result.current.error).toBeTruthy();
		expect(result.current.error.message).not.toBe('');
		expect(result.current.hasLoaded).toBe(false);
		expect(result.current.publicProducts).toEqual([]);
	});

	it('does not treat a genuinely empty public catalog as an error', async () => {
		const contextValue = {
			apiResponse,
			authInitialized: true,
			getProducts: vi.fn().mockResolvedValue([]),
			findProductsByUserId: vi.fn().mockResolvedValue([]),
			errorHandler: {
				handleApiError: vi.fn(),
				showNetworkError: vi.fn(),
			},
			publicProductsRefreshTrigger: 0,
			productsRefreshTrigger: 0,
		};

		const { result } = renderHook(() => usePublicProducts(), {
			wrapper: createWrapper(contextValue),
		});

		await waitFor(() => {
			expect(result.current.hasLoaded).toBe(true);
		});

		expect(result.current.error).toBeNull();
		expect(result.current.publicProducts).toEqual([]);
	});

	it('sets an error in useFetchUserProducts when the read returns null', async () => {
		const contextValue = {
			apiResponse,
			authInitialized: true,
			findProductsByUserId: vi.fn().mockResolvedValue(null),
			errorHandler: {
				handleApiError: vi.fn(),
				showNetworkError: vi.fn(),
			},
			productsRefreshTrigger: 0,
		};

		const { result } = renderHook(() => useFetchUserProducts(), {
			wrapper: createWrapper(contextValue),
		});

		await waitFor(() => {
			expect(result.current.loading).toBe(false);
		});

		expect(result.current.error).toBeTruthy();
		expect(result.current.error.message).not.toBe('');
		expect(result.current.products).toEqual([]);
	});

	it('does not treat a genuinely empty vanity as an error', async () => {
		const contextValue = {
			apiResponse,
			authInitialized: true,
			findProductsByUserId: vi.fn().mockResolvedValue([]),
			errorHandler: {
				handleApiError: vi.fn(),
				showNetworkError: vi.fn(),
			},
			productsRefreshTrigger: 0,
		};

		const { result } = renderHook(() => useFetchUserProducts(), {
			wrapper: createWrapper(contextValue),
		});

		await waitFor(() => {
			expect(result.current.loading).toBe(false);
		});

		expect(result.current.error).toBeNull();
		expect(result.current.products).toEqual([]);
	});
});
