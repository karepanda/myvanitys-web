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

	it('loads and concatenates all search pages when no pagination options are given', async () => {
		productApiAdapter.get
			.mockResolvedValueOnce({
				content: [{ id: '1' }],
				page: 0,
				size: 100,
				totalElements: 2,
				totalPages: 2,
			})
			.mockResolvedValueOnce({
				content: [{ id: '2' }],
				page: 1,
				size: 100,
				totalElements: 2,
				totalPages: 2,
			});

		const result = await searchProductService.searchProducts(
			token,
			'lip',
			{},
			errorHandler
		);

		expect(productApiAdapter.get).toHaveBeenNthCalledWith(
			1,
			'/products/search?query=lip&page=0&size=100',
			token,
			errorHandler
		);
		expect(productApiAdapter.get).toHaveBeenNthCalledWith(
			2,
			'/products/search?query=lip&page=1&size=100',
			token,
			errorHandler
		);
		expect(result).toEqual([{ id: '1' }, { id: '2' }]);
	});

	it('propagates a failed page instead of returning an empty result', async () => {
		productApiAdapter.get
			.mockResolvedValueOnce({
				content: [{ id: '1' }],
				page: 0,
				size: 100,
				totalElements: 2,
				totalPages: 2,
			})
			.mockResolvedValueOnce(null);

		await expect(
			searchProductService.searchProducts(
				token,
				'lip',
				{},
				errorHandler
			)
		).rejects.toThrow('Failed to load page 1');
	});

	it('forwards the abort signal without adding it to the query string', async () => {
		const controller = new AbortController();
		productApiAdapter.get.mockResolvedValue({
			content: [],
			page: 0,
			size: 100,
			totalElements: 0,
			totalPages: 0,
		});

		await searchProductService.searchProducts(
			token,
			'lip',
			{ signal: controller.signal },
			errorHandler
		);

		expect(productApiAdapter.get).toHaveBeenCalledWith(
			'/products/search?query=lip&page=0&size=100',
			token,
			errorHandler
		);
	});

	it('stops requesting search pages when the signal is aborted', async () => {
		const controller = new AbortController();
		let resolveFirst;
		productApiAdapter.get
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveFirst = resolve;
					})
			)
			.mockResolvedValue({
				content: [{ id: '2' }],
				page: 1,
				size: 100,
				totalElements: 2,
				totalPages: 2,
			});

		const promise = searchProductService.searchProducts(
			token,
			'lip',
			{ signal: controller.signal },
			errorHandler
		);

		controller.abort();
		resolveFirst({
			content: [{ id: '1' }],
			page: 0,
			size: 100,
			totalElements: 2,
			totalPages: 2,
		});

		await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
		expect(productApiAdapter.get).toHaveBeenCalledTimes(1);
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
