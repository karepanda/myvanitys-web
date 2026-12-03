// services/product/operations/readProductService.js
import { productApiAdapter } from '../adapters/productApiAdapter';
import {
	DEFAULT_PAGE,
	DEFAULT_PAGE_SIZE,
	MAX_PAGES,
	fetchAllPages,
	normalizePageParams,
} from '../../../utils/pagination';

const loadAllProductPages = async (endpoint, token, errorHandler) => {
	const { items, truncated } = await fetchAllPages((page, size) =>
		productApiAdapter.get(
			`${endpoint}?page=${page}&size=${size}`,
			token,
			errorHandler
		)
	);

	if (truncated) {
		console.warn(
			`Product results truncated after ${MAX_PAGES} pages for ${endpoint}`
		);
	}

	return items;
};

export const readProductService = {
	/**
	 * Gets all products across pages
	 * @param {string} token - Authorization token
	 * @param {Object} errorHandler - Error handler instance
	 * @returns {Promise<Array>} - Flat array of products
	 */
	getProducts: async (token, errorHandler) => {
		return await loadAllProductPages('/products', token, errorHandler);
	},

	/**
	 * Gets a product by ID
	 * @param {string} token - Authorization token
	 * @param {string} productId - Product identifier
	 * @param {Object} errorHandler - Error handler instance
	 * @returns {Promise<Object|null>} - Product object or null in case of error
	 */
	getProductById: async (token, productId, errorHandler) => {
		return await productApiAdapter.get(
			`/products/${productId}`,
			token,
			errorHandler
		);
	},

	/**
	 * Finds products by user ID
	 * @param {string} token - Authorization token
	 * @param {string} userId - User identifier to filter products
	 * @param {Object} errorHandler - Error handler instance (optional)
	 * @returns {Promise<Array>} - Flat array of the user's products
	 */
	findProductsByUserId: async (token, userId, errorHandler) => {
		try {
			if (!token || !userId) {
				console.warn('Missing token or userId for findProductsByUserId');
				return [];
			}

			const products = await loadAllProductPages(
				`/users/${userId}/products`,
				token,
				errorHandler
			);

			return products.map((product) => ({
				...product,
				inUserCollection: true,
			}));
		} catch (error) {
			console.error(
				`Error in findProductsByUserId for user ${userId}:`,
				error
			);
			throw error;
		}
	},

	/**
	 * Gets featured products
	 * @param {string} token - Authorization token
	 * @param {number} limit - Maximum number of products to return
	 * @param {Object} errorHandler - Error handler instance
	 * @returns {Promise<Array|null>} - Array of featured products or null in case of error
	 */
	getFeaturedProducts: async (token, limit = 5, errorHandler) => {
		return await productApiAdapter.get(
			`/products/featured?limit=${limit}`,
			token,
			errorHandler
		);
	},

	/**
	 * Gets all products with collection status for the current user
	 * @param {string} token - Authorization token
	 * @param {Object} errorHandler - Error handler instance
	 * @returns {Promise<Array>} - Flat array of products with collection status
	 */
	getAllProductsWithCollectionStatus: async (token, errorHandler) => {
		try {
			// Validate required parameters
			if (!token) {
				console.warn(
					'Missing token for getAllProductsWithCollectionStatus'
				);
				return [];
			}

			return await loadAllProductPages(
				'/products',
				token,
				errorHandler
			);
		} catch (error) {
			console.error(' Error in getAllProductsWithCollectionStatus:', error);
			throw error;
		}
	},

	/**
	 *  NUEVA: Adds an existing product to user's vanity
	 * @param {string} token - Authorization token
	 * @param {string} productId - Product identifier to add to vanity
	 * @param {Object} errorHandler - Error handler instance
	 * @returns {Promise<Object|null>} - Product object or null in case of error
	 */
	addProductToUserVanity: async (token, productId, errorHandler) => {
		try {
			// Validate required parameters
			if (!token || !productId) {
				console.warn(
					'Missing token or productId for addProductToUserVanity'
				);
				return null;
			}

			// Call the API using the adapter
			const product = await productApiAdapter.post(
				`/products/${productId}/add-to-vanity`,
				{}, // No body needed, productId is in URL
				token,
				errorHandler
			);

			return product;
		} catch (error) {
			console.error('Error in addProductToUserVanity:', error);

			// Return null to indicate failure
			return null;
		}
	},

	/**
	 * Gets paginated products
	 * @param {string} token - Authorization token
	 * @param {number} page - Zero-based page number
	 * @param {number} size - Page size (1-100)
	 * @param {Object} errorHandler - Error handler instance
	 * @returns {Promise<Object|null>} - Paginated products response or null in case of error
	 */
	getProductsPaginated: async (
		token,
		page = DEFAULT_PAGE,
		size = DEFAULT_PAGE_SIZE,
		errorHandler
	) => {
		const safeParams = normalizePageParams({ page, size });

		return await productApiAdapter.get(
			`/products?page=${safeParams.page}&size=${safeParams.size}`,
			token,
			errorHandler
		);
	},

	/**
	 * Gets product categories
	 * @param {string} token - Authorization token
	 * @param {Object} errorHandler - Error handler instance
	 * @returns {Promise<Array|null>} - Array of categories or null in case of error
	 */
	getProductCategories: async (token, errorHandler) => {
		return await productApiAdapter.get(
			'/products/categories',
			token,
			errorHandler
		);
	},
};

export default readProductService;
