/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import 'react';
import { VanitysContext } from '../../context';
import { useMyReviews } from '../../hooks';
import { productFacade } from '../../services/product/productFacade';

vi.mock('react-i18next', async (importOriginal) => {
	const actual = await importOriginal();

	return {
		...actual,
		useTranslation: () => ({ t: (key) => key }),
	};
});

vi.mock('../../services/product/productFacade', () => ({
	productFacade: {
		getMyReviews: vi.fn(),
	},
}));

const errorHandler = {
	clearLastError: vi.fn(),
	getLastError: vi.fn(),
};

const wrapper = ({ children }) => (
	<VanitysContext.Provider value={{ errorHandler }}>
		{children}
	</VanitysContext.Provider>
);

const firstPage = {
	content: [{ id: 'review-1', comment: 'First review' }],
	page: 0,
	size: 20,
	totalElements: 2,
	totalPages: 2,
};

const secondPage = {
	content: [{ id: 'review-2', comment: 'Second review' }],
	page: 1,
	size: 20,
	totalElements: 2,
	totalPages: 2,
};

const waitForFirstLoad = async (result) => {
	await waitFor(() => {
		expect(result.current.loading).toBe(false);
	});
};

describe('useMyReviews', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		errorHandler.getLastError.mockReturnValue(null);
	});

	it('loads page zero on mount and stores content instead of the envelope', async () => {
		productFacade.getMyReviews.mockResolvedValue(firstPage);

		const { result } = renderHook(() => useMyReviews('token-1'), {
			wrapper,
		});

		await waitForFirstLoad(result);

		expect(productFacade.getMyReviews).toHaveBeenCalledWith(
			'token-1',
			{ page: 0, size: 20 },
			errorHandler
		);
		expect(result.current.reviews).toEqual(firstPage.content);
		expect(result.current.pagination).toEqual({
			page: 0,
			size: 20,
			totalElements: 2,
			totalPages: 2,
		});
		expect(result.current.error).toBeNull();
	});

	it('does not request reviews without a token', async () => {
		renderHook(() => useMyReviews(null), { wrapper });

		await act(async () => {});

		expect(productFacade.getMyReviews).not.toHaveBeenCalled();
	});

	it('appends the next page in order', async () => {
		productFacade.getMyReviews
			.mockResolvedValueOnce(firstPage)
			.mockResolvedValueOnce(secondPage);

		const { result } = renderHook(() => useMyReviews('token-1'), {
			wrapper,
		});

		await waitForFirstLoad(result);

		await act(async () => {
			await result.current.loadMore();
		});

		expect(productFacade.getMyReviews).toHaveBeenLastCalledWith(
			'token-1',
			{ page: 1, size: 20 },
			errorHandler
		);
		expect(result.current.reviews).toEqual([
			{ id: 'review-1', comment: 'First review' },
			{ id: 'review-2', comment: 'Second review' },
		]);
		expect(result.current.pagination.page).toBe(1);
		expect(result.current.loadMoreError).toBeNull();
	});

	it('keeps loaded reviews when loading the next page fails', async () => {
		productFacade.getMyReviews
			.mockResolvedValueOnce(firstPage)
			.mockResolvedValueOnce(null);
		errorHandler.getLastError.mockReturnValue({
			message: 'Could not load more',
		});

		const { result } = renderHook(() => useMyReviews('token-1'), {
			wrapper,
		});

		await waitForFirstLoad(result);

		await act(async () => {
			await result.current.loadMore();
		});

		expect(result.current.reviews).toEqual(firstPage.content);
		expect(result.current.loadMoreError).toBe('Could not load more');
		expect(result.current.error).toBeNull();
		expect(result.current.loadingMore).toBe(false);
	});

	it('keeps an empty page distinct from an error', async () => {
		productFacade.getMyReviews.mockResolvedValueOnce({
			content: [],
			page: 0,
			size: 20,
			totalElements: 0,
			totalPages: 0,
		});

		const { result } = renderHook(() => useMyReviews('token-1'), {
			wrapper,
		});

		await waitForFirstLoad(result);

		expect(result.current.reviews).toEqual([]);
		expect(result.current.error).toBeNull();
		expect(result.current.pagination.totalElements).toBe(0);
	});

	it('sets an error instead of an empty page when the first load fails', async () => {
		productFacade.getMyReviews.mockResolvedValueOnce(null);
		errorHandler.getLastError.mockReturnValue({
			message: 'Could not load reviews',
		});

		const { result } = renderHook(() => useMyReviews('token-1'), {
			wrapper,
		});

		await waitForFirstLoad(result);

		expect(result.current.reviews).toEqual([]);
		expect(result.current.error).toBe('Could not load reviews');
	});

	it('ignores a stale response after the token changes', async () => {
		let resolveFirst;
		const firstRequest = new Promise((resolve) => {
			resolveFirst = resolve;
		});
		productFacade.getMyReviews
			.mockImplementationOnce(() => firstRequest)
			.mockResolvedValueOnce({
				content: [{ id: 'second-token-review' }],
				page: 0,
				size: 20,
				totalElements: 1,
				totalPages: 1,
			});

		const { result, rerender } = renderHook(
			({ token }) => useMyReviews(token),
			{ wrapper, initialProps: { token: 'token-1' } }
		);

		rerender({ token: 'token-2' });

		await waitFor(() => {
			expect(result.current.reviews).toEqual([
				{ id: 'second-token-review' },
			]);
		});

		await act(async () => {
			resolveFirst({
				content: [{ id: 'first-token-review' }],
				page: 0,
				size: 20,
				totalElements: 1,
				totalPages: 1,
			});
			await firstRequest;
		});

		expect(result.current.reviews).toEqual([
			{ id: 'second-token-review' },
		]);
	});

	it('retries the first page after an error', async () => {
		productFacade.getMyReviews
			.mockResolvedValueOnce(null)
			.mockResolvedValueOnce(firstPage);

		const { result } = renderHook(() => useMyReviews('token-1'), {
			wrapper,
		});

		await waitForFirstLoad(result);
		expect(result.current.error).toBe('errors.loadFailed');

		await act(async () => {
			await result.current.retry();
		});

		expect(result.current.reviews).toEqual(firstPage.content);
		expect(result.current.error).toBeNull();
		expect(productFacade.getMyReviews).toHaveBeenLastCalledWith(
			'token-1',
			{ page: 0, size: 20 },
			errorHandler
		);
	});
});
