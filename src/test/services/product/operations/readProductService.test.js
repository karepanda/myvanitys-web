import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readProductService } from '../../../../services/product/operations/readProductService';
import { productApiAdapter } from '../../../../services/product/adapters/productApiAdapter';
import { MAX_PAGES } from '../../../../utils/pagination';

vi.mock('../../../../services/product/adapters/productApiAdapter', () => ({
	productApiAdapter: {
		get: vi.fn(),
	},
}));

const pageOf = (content, page, totalPages) => ({
	content,
	page,
	size: 100,
	totalElements: content.length,
	totalPages,
});

describe('readProductService paginated reads', () => {
	const token = 'test-token';
	const products = [
		{ id: '1', name: 'One' },
		{ id: '2', name: 'Two' },
	];
	const errorHandler = {};

	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('returns an empty list for an empty page envelope', async () => {
		productApiAdapter.get.mockResolvedValue(pageOf([], 0, 0));

		const result = await readProductService.getProducts(token, errorHandler);

		expect(productApiAdapter.get).toHaveBeenCalledTimes(1);
		expect(productApiAdapter.get).toHaveBeenCalledWith(
			'/products?page=0&size=100',
			token,
			errorHandler
		);
		expect(result).toEqual([]);
	});

	it('returns a single page and stops when totalPages is one', async () => {
		productApiAdapter.get.mockResolvedValue(pageOf(products, 0, 1));

		const result = await readProductService.getProducts(token, errorHandler);

		expect(productApiAdapter.get).toHaveBeenCalledTimes(1);
		expect(result).toEqual(products);
	});

	it('concatenates three pages sequentially in order', async () => {
		const pages = [
			pageOf([{ id: '1' }], 0, 3),
			pageOf([{ id: '2' }], 1, 3),
			pageOf([{ id: '3' }], 2, 3),
		];
		productApiAdapter.get.mockImplementation((endpoint) => {
			const page = Number(new URLSearchParams(endpoint.split('?')[1]).get('page'));
			return Promise.resolve(pages[page]);
		});

		const result = await readProductService.getProducts(token, errorHandler);

		expect(productApiAdapter.get).toHaveBeenCalledTimes(3);
		expect(productApiAdapter.get).toHaveBeenNthCalledWith(
			1,
			'/products?page=0&size=100',
			token,
			errorHandler
		);
		expect(productApiAdapter.get).toHaveBeenNthCalledWith(
			2,
			'/products?page=1&size=100',
			token,
			errorHandler
		);
		expect(productApiAdapter.get).toHaveBeenNthCalledWith(
			3,
			'/products?page=2&size=100',
			token,
			errorHandler
		);
		expect(result.map((product) => product.id)).toEqual(['1', '2', '3']);
	});

	it('stops at the page cap and warns once when more pages exist', async () => {
		productApiAdapter.get.mockImplementation((endpoint) => {
			const page = Number(new URLSearchParams(endpoint.split('?')[1]).get('page'));
			return Promise.resolve(pageOf([{ id: String(page) }], page, 12));
		});

		const result = await readProductService.getProducts(token, errorHandler);

		expect(productApiAdapter.get).toHaveBeenCalledTimes(MAX_PAGES);
		expect(result).toHaveLength(MAX_PAGES);
		expect(console.warn).toHaveBeenCalledTimes(1);
	});

	it('propagates a 429 on the second page without returning partial data', async () => {
		const failingErrorHandler = { handleApiError: vi.fn() };
		productApiAdapter.get
			.mockResolvedValueOnce(pageOf([{ id: '1' }], 0, 3))
			.mockResolvedValueOnce(pageOf([{ id: '2' }], 1, 3))
			.mockImplementationOnce(() => {
				failingErrorHandler.handleApiError('product', 429, '{}', token);
				return Promise.resolve(null);
			});

		await expect(
			readProductService.getProducts(token, failingErrorHandler)
		).rejects.toThrow('Failed to load page 2');

		expect(productApiAdapter.get).toHaveBeenCalledTimes(3);
		expect(failingErrorHandler.handleApiError).toHaveBeenCalledWith(
			'product',
			429,
			'{}',
			token
		);
	});

	it('treats a missing totalPages value as a single page', async () => {
		productApiAdapter.get.mockResolvedValue({
			content: products,
			page: 0,
			size: 100,
			totalElements: 2,
		});

		const result = await readProductService.getProducts(token, errorHandler);

		expect(productApiAdapter.get).toHaveBeenCalledTimes(1);
		expect(result).toEqual(products);
	});

	it('treats a legacy plain array as a single page', async () => {
		productApiAdapter.get.mockResolvedValue(products);

		const result = await readProductService.getProducts(token, errorHandler);

		expect(productApiAdapter.get).toHaveBeenCalledTimes(1);
		expect(result).toEqual(products);
	});

	it('loads every user product page and marks the collection', async () => {
		productApiAdapter.get
			.mockResolvedValueOnce(pageOf([{ id: '1' }], 0, 2))
			.mockResolvedValueOnce(pageOf([{ id: '2' }], 1, 2));

		const result = await readProductService.findProductsByUserId(
			token,
			'user-1',
			errorHandler
		);

		expect(productApiAdapter.get).toHaveBeenCalledTimes(2);
		expect(productApiAdapter.get).toHaveBeenNthCalledWith(
			1,
			'/users/user-1/products?page=0&size=100',
			token,
			errorHandler
		);
		expect(productApiAdapter.get).toHaveBeenNthCalledWith(
			2,
			'/users/user-1/products?page=1&size=100',
			token,
			errorHandler
		);
		expect(result).toEqual([
			{ id: '1', inUserCollection: true },
			{ id: '2', inUserCollection: true },
		]);
	});

	it('loads every collection-status page as a flat array', async () => {
		productApiAdapter.get
			.mockResolvedValueOnce(pageOf([{ id: '1' }], 0, 2))
			.mockResolvedValueOnce(pageOf([{ id: '2' }], 1, 2));

		const result =
			await readProductService.getAllProductsWithCollectionStatus(
				token,
				errorHandler
			);

		expect(productApiAdapter.get).toHaveBeenCalledTimes(2);
		expect(result).toEqual([{ id: '1' }, { id: '2' }]);
	});

	it('propagates a page failure from findProductsByUserId', async () => {
		const failingErrorHandler = { handleApiError: vi.fn() };
		productApiAdapter.get
			.mockResolvedValueOnce(pageOf([{ id: '1' }], 0, 3))
			.mockImplementationOnce(() => {
				failingErrorHandler.handleApiError('product', 429, '{}', token);
				return Promise.resolve(null);
			});

		await expect(
			readProductService.findProductsByUserId(
				token,
				'user-1',
				failingErrorHandler
			)
		).rejects.toThrow('Failed to load page 1');

		expect(failingErrorHandler.handleApiError).toHaveBeenCalledWith(
			'product',
			429,
			'{}',
			token
		);
	});

	it('clamps invalid pagination parameters before requesting a page', async () => {
		productApiAdapter.get.mockResolvedValue({ content: [] });

		await readProductService.getProductsPaginated(
			token,
			-2,
			500,
			errorHandler
		);

		expect(productApiAdapter.get).toHaveBeenCalledWith(
			'/products?page=0&size=100',
			token,
			errorHandler
		);
	});
});
