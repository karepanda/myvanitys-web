import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readProductService } from '../../../../services/product/operations/readProductService';
import { productApiAdapter } from '../../../../services/product/adapters/productApiAdapter';

vi.mock('../../../../services/product/adapters/productApiAdapter', () => ({
	productApiAdapter: {
		get: vi.fn(),
	},
}));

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

	it('unwraps the product page envelope in getProducts', async () => {
		productApiAdapter.get.mockResolvedValue({
			content: products,
			page: 0,
			size: 20,
			totalElements: 2,
			totalPages: 1,
		});

		const result = await readProductService.getProducts(token, errorHandler);

		expect(productApiAdapter.get).toHaveBeenCalledWith(
			'/products',
			token,
			errorHandler
		);
		expect(result).toEqual(products);
	});

	it('unwraps and marks every product in findProductsByUserId', async () => {
		productApiAdapter.get.mockResolvedValue({
			content: products,
			page: 0,
			size: 20,
			totalElements: 2,
			totalPages: 1,
		});

		const result = await readProductService.findProductsByUserId(
			token,
			'user-1',
			errorHandler
		);

		expect(result).toEqual([
			{ id: '1', name: 'One', inUserCollection: true },
			{ id: '2', name: 'Two', inUserCollection: true },
		]);
	});

	it('unwraps the product page envelope in getAllProductsWithCollectionStatus', async () => {
		productApiAdapter.get.mockResolvedValue({
			content: products,
			page: 0,
			size: 20,
			totalElements: 2,
			totalPages: 1,
		});

		const result =
			await readProductService.getAllProductsWithCollectionStatus(
				token,
				errorHandler
			);

		expect(result).toEqual(products);
	});

	it('returns an empty list for an empty page', async () => {
		productApiAdapter.get.mockResolvedValue({
			content: [],
			page: 4,
			size: 20,
			totalElements: 3,
			totalPages: 1,
		});

		await expect(
			readProductService.getProducts(token, errorHandler)
		).resolves.toEqual([]);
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
