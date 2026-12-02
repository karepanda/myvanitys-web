import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { searchProductService } from '../../../../services/product/operations/searchProductService';
import { productApiAdapter } from '../../../../services/product/adapters/productApiAdapter';

vi.mock('../../../../services/product/adapters/productApiAdapter', () => ({
	productApiAdapter: {
		get: vi.fn(),
	},
}));

describe('searchProductService paginated search', () => {
	const token = 'test-token';
	const errorHandler = {};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('unwraps the page envelope and validates pagination options', async () => {
		const products = [{ id: '1', name: 'Lipstick' }];
		productApiAdapter.get.mockResolvedValue({
			content: products,
			page: 0,
			size: 100,
			totalElements: 1,
			totalPages: 1,
		});

		const result = await searchProductService.searchProducts(
			token,
			'lip',
			{ page: -1, size: 500, category: 'Lips' },
			errorHandler
		);

		expect(productApiAdapter.get).toHaveBeenCalledWith(
			'/products/search?query=lip&category=Lips&page=0&size=100',
			token,
			errorHandler
		);
		expect(result).toEqual(products);
	});

	it('returns an empty list for an empty search page', async () => {
		productApiAdapter.get.mockResolvedValue({
			content: [],
			page: 0,
			size: 20,
			totalElements: 0,
			totalPages: 0,
		});

		await expect(
			searchProductService.searchProducts(token, 'lip', {}, errorHandler)
		).resolves.toEqual([]);
	});
});
