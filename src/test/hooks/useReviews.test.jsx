/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import 'react';
import { VanitysContext } from '../../context';
import { useReviews } from '../../hooks/useReviews';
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
		getProductReviews: vi.fn(),
		addReviewToProduct: vi.fn(),
		updateReview: vi.fn(),
		deleteReview: vi.fn(),
	},
}));

const errorHandler = { handleApiError: vi.fn() };

const wrapper = ({ children }) => (
	<VanitysContext.Provider value={{ errorHandler }}>
		{children}
	</VanitysContext.Provider>
);

describe('useReviews paginated reads', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('stores the page content instead of the envelope and exposes metadata', async () => {
		const content = [{ id: 'review-1', rating: 5, comment: 'Lovely' }];
		productFacade.getProductReviews.mockResolvedValue({
			content,
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
		});

		const { result } = renderHook(
			() => useReviews('product-1', 'token-1'),
			{ wrapper }
		);

		await act(async () => {
			await result.current.loadReviews();
		});

		expect(productFacade.getProductReviews).toHaveBeenCalledWith(
			'token-1',
			'product-1',
			{ page: 0, size: 20 },
			errorHandler
		);
		expect(result.current.reviews).toEqual(content);
		expect(result.current.pagination).toEqual({
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
		});
	});

	it('replaces reviews with an empty list for an empty page', async () => {
		productFacade.getProductReviews.mockResolvedValue({
			content: [],
			page: 3,
			size: 20,
			totalElements: 2,
			totalPages: 1,
		});

		const { result } = renderHook(
			() => useReviews('product-1', 'token-1'),
			{ wrapper }
		);

		await act(async () => {
			await result.current.loadReviews();
		});

		expect(result.current.reviews).toEqual([]);
		expect(result.current.pagination).toEqual({
			page: 3,
			size: 20,
			totalElements: 2,
			totalPages: 1,
		});
	});

	it('validates pagination parameters and requires a token', async () => {
		productFacade.getProductReviews.mockResolvedValue({ content: [] });

		const { result } = renderHook(
			() => useReviews('product-1', 'token-1'),
			{ wrapper }
		);

		await act(async () => {
			await result.current.loadReviews({ page: -4, size: 250 });
		});

		expect(productFacade.getProductReviews).toHaveBeenCalledWith(
			'token-1',
			'product-1',
			{ page: 0, size: 100 },
			errorHandler
		);

		vi.clearAllMocks();
		const withoutToken = renderHook(
			() => useReviews('product-1'),
			{ wrapper }
		);

		await act(async () => {
			await withoutToken.result.current.loadReviews();
		});

		expect(productFacade.getProductReviews).not.toHaveBeenCalled();
	});
});
