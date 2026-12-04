import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { reviewService } from '../../../../services/product/operations/reviewService';
import { productApiAdapter } from '../../../../services/product/adapters/productApiAdapter';

vi.mock('../../../../services/product/adapters/productApiAdapter', () => ({
	productApiAdapter: {
		get: vi.fn(),
	},
}));

describe('reviewService.getMyReviews', () => {
	const token = 'test-token';
	const errorHandler = {};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, 'warn').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('requests the authenticated user reviews with normalized pagination', async () => {
		productApiAdapter.get.mockResolvedValue({
			content: [],
			page: 0,
			size: 100,
			totalElements: 0,
			totalPages: 0,
		});

		await reviewService.getMyReviews(
			token,
			{ page: -1, size: 500 },
			errorHandler
		);

		expect(productApiAdapter.get).toHaveBeenCalledWith(
			'/users/me/reviews?page=0&size=100',
			token,
			errorHandler
		);
	});

	it('uses the API defaults when pagination parameters are omitted', async () => {
		productApiAdapter.get.mockResolvedValue({ content: [] });

		await reviewService.getMyReviews(token);

		expect(productApiAdapter.get).toHaveBeenCalledWith(
			'/users/me/reviews?page=0&size=20',
			token,
			undefined
		);
	});

	it('does not call the API without a token', async () => {
		await expect(reviewService.getMyReviews(null, { page: 0 })).resolves.toBeNull();

		expect(productApiAdapter.get).not.toHaveBeenCalled();
	});
});

describe('reviewService.getProductReviews', () => {
	const token = 'test-token';
	const errorHandler = {};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, 'warn').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('sends the bearer token plus validated page and size parameters', async () => {
		productApiAdapter.get.mockResolvedValue({
			content: [],
			page: 0,
			size: 100,
			totalElements: 0,
			totalPages: 0,
		});

		await reviewService.getProductReviews(
			token,
			'product-1',
			{ page: -1, size: 500, sortBy: 'createdAt' },
			errorHandler
		);

		expect(productApiAdapter.get).toHaveBeenCalledWith(
			'/products/product-1/reviews?page=0&size=100&sortBy=createdAt',
			token,
			errorHandler
		);
	});

	it('uses the API defaults when pagination parameters are omitted', async () => {
		productApiAdapter.get.mockResolvedValue({ content: [] });

		await reviewService.getProductReviews(token, 'product-1');

		expect(productApiAdapter.get).toHaveBeenCalledWith(
			'/products/product-1/reviews?page=0&size=20',
			token,
			undefined
		);
	});

	it('does not call the API without a token or product id', async () => {
		await expect(
			reviewService.getProductReviews(null, 'product-1')
		).resolves.toBeNull();
		await expect(
			reviewService.getProductReviews(token, null)
		).resolves.toBeNull();

		expect(productApiAdapter.get).not.toHaveBeenCalled();
	});
});
