// src/hooks/useProductSearch.js
import { useState, useContext, useCallback, useRef } from 'react';
import { VanitysContext } from '../context';
import { productFacade } from '../services/product/productFacade';
import { normalizeProductCollection } from '../utils/dashboardProducts';
import { getErrorMessage } from '../utils/errorMessages';
import { trackEvent } from '../services/analytics/googleAnalytics';

export const useProductSearch = () => {
	const [searchResults, setSearchResults] = useState([]);
	const [isSearching, setIsSearching] = useState(false);
	const [searchError, setSearchError] = useState(null);
	const [hasSearched, setHasSearched] = useState(false);
	const [lastSearchQuery, setLastSearchQuery] = useState('');
	const requestIdRef = useRef(0);
	const abortControllerRef = useRef(null);

	const { apiResponse, authInitialized, errorHandler } =
		useContext(VanitysContext);

	const searchProducts = useCallback(async (query, options = {}) => {
		console.log('🔍 SEARCH: Starting search...');

		if (!query || query.trim().length < 2) {
			console.warn('SEARCH: Query must be at least 2 characters long');
			setSearchError('Search query must be at least 2 characters long');
			return false;
		}

		if (!authInitialized || !apiResponse?.token) {
			setSearchError('User not authenticated');
			return false;
		}

		const requestId = requestIdRef.current + 1;
		requestIdRef.current = requestId;

		abortControllerRef.current?.abort();
		const controller = new AbortController();
		abortControllerRef.current = controller;

		console.log(`🚀 SEARCH: Starting search for: "${query}"`);
		errorHandler?.clearLastError?.();
		setIsSearching(true);
		setSearchError(null);
		setLastSearchQuery(query.trim());

		try {
			const results = await productFacade.searchProducts(
				apiResponse.token,
				query.trim(),
				{ ...options, signal: controller.signal },
				errorHandler
			);

			if (requestId !== requestIdRef.current) return false;

			const searchResults = normalizeProductCollection(results);

			setSearchResults(searchResults);
			setSearchError(null);
			setHasSearched(true);
			trackEvent('product_search', {
				result_count: searchResults.length,
			});

			return true;
		} catch (err) {
			if (
				requestId !== requestIdRef.current ||
				err?.name === 'AbortError'
			) {
				return false;
			}

			console.error('SEARCH: Error searching products:', err);

			setSearchResults([]);
			setSearchError(
				errorHandler?.getLastError?.()?.message ||
					getErrorMessage('product', 'loadFailed').message
			);
			setHasSearched(true);

			return false;
		} finally {
			if (requestId === requestIdRef.current) {
				abortControllerRef.current = null;
				setIsSearching(false);
			}
		}
	}, [apiResponse?.token, authInitialized, errorHandler]);

	/**
	 * Search products by category
	 */
	const searchByCategory = async (categoryId) => {
		if (!categoryId) {
			console.warn('🔍 CATEGORY SEARCH: Category ID is required');
			setSearchError('Category ID is required');
			return false;
		}

		if (!authInitialized || !apiResponse?.token) {
			setSearchError('User not authenticated');
			return false;
		}

		setIsSearching(true);
		setSearchError(null);
		setLastSearchQuery(`Category: ${categoryId}`);

		try {
			const results = await productFacade.searchProductsByCategory(
				apiResponse.token,
				categoryId,
				errorHandler
			);

			const categoryResults = normalizeProductCollection(results);

			setSearchResults(categoryResults);
			setSearchError(null);
			setHasSearched(true);
			trackEvent('product_category_search', {
				result_count: categoryResults.length,
			});

			return true;
		} catch (err) {
			console.error('CATEGORY SEARCH: Error searching by category:', err);

			// Error handling
			if (errorHandler) {
				if (!navigator.onLine) {
					errorHandler.showNetworkError('noConnection');
				} else if (err.status >= 500) {
					errorHandler.handleApiError(
						'category-search',
						err.status,
						'Server error searching by category'
					);
				} else {
					console.warn('Non-critical error searching by category:', err);
				}
			}

			setSearchResults([]);
			setSearchError(err.message || 'Category search failed');
			setHasSearched(true);

			return false;
		} finally {
			setIsSearching(false);
		}
	};

	const clearSearch = () => {
		setSearchResults([]);
		setSearchError(null);
		setHasSearched(false);
		setLastSearchQuery('');
	};

	/**
	 * Filter current search results by additional criteria
	 */
	const filterSearchResults = (filterFn) => {
		if (!hasSearched) {
			console.warn('SEARCH: Cannot filter - no search performed yet');
			return;
		}

		const filteredResults = searchResults.filter(filterFn);
		setSearchResults(filteredResults);
	};

	return {
		// Data
		searchResults,
		isSearching,
		searchError,
		hasSearched,
		lastSearchQuery,

		// Functions
		searchProducts,
		searchByCategory,
		clearSearch,
		filterSearchResults,
	};
};
