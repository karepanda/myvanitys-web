// hooks/useMyReviews.js
import { useState, useCallback, useContext, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { productFacade } from '../services/product/productFacade';
import { VanitysContext } from '../context';
import {
	DEFAULT_PAGE,
	DEFAULT_PAGE_SIZE,
	getPageContent,
	getPageMeta,
	normalizePageParams,
} from '../utils/pagination';

const createEmptyPagination = () => ({
	page: DEFAULT_PAGE,
	size: DEFAULT_PAGE_SIZE,
	totalElements: 0,
	totalPages: 0,
});

const getLoadError = (errorHandler, t) =>
	errorHandler?.getLastError?.()?.message || t('errors.loadFailed');

export const useMyReviews = (token) => {
	const { t } = useTranslation('reviews');
	const context = useContext(VanitysContext);
	const errorHandler = context?.errorHandler ?? null;
	const [reviews, setReviews] = useState([]);
	const [pagination, setPagination] = useState(createEmptyPagination);
	const [loading, setLoading] = useState(false);
	const [loadingMore, setLoadingMore] = useState(false);
	const [error, setError] = useState(null);
	const [loadMoreError, setLoadMoreError] = useState(null);
	const requestIdRef = useRef(0);
	const tRef = useRef(t);
	const errorHandlerRef = useRef(errorHandler);

	tRef.current = t;
	errorHandlerRef.current = errorHandler;

	/**
	 * Loads the first page of the authenticated user's reviews.
	 */
	const loadFirstPage = useCallback(async (params = {}) => {
		if (!token) return;

		const requestId = requestIdRef.current + 1;
		requestIdRef.current = requestId;
		const pageParams = normalizePageParams({ ...params, page: DEFAULT_PAGE });
		const activeErrorHandler = errorHandlerRef.current;

		activeErrorHandler?.clearLastError?.();
		setReviews([]);
		setPagination(createEmptyPagination());
		setLoading(true);
		setError(null);
		setLoadingMore(false);
		setLoadMoreError(null);

		try {
			const result = await productFacade.getMyReviews(
				token,
				pageParams,
				activeErrorHandler
			);

			if (requestId !== requestIdRef.current) return;

			if (result) {
				setReviews(getPageContent(result));
				setPagination(getPageMeta(result));
			} else {
				setError(getLoadError(activeErrorHandler, tRef.current));
			}
		} catch (err) {
			if (requestId !== requestIdRef.current) return;

			setError(getLoadError(activeErrorHandler, tRef.current));
			console.error('Error loading my reviews:', err);
		} finally {
			if (requestId === requestIdRef.current) {
				setLoading(false);
			}
		}
	}, [token]);

	useEffect(() => {
		requestIdRef.current += 1;
		setReviews([]);
		setPagination(createEmptyPagination());
		setLoading(false);
		setLoadingMore(false);
		setError(null);
		setLoadMoreError(null);

		if (token) {
			loadFirstPage();
		}

		return () => {
			requestIdRef.current += 1;
		};
	}, [token, loadFirstPage]);

	/**
	 * Loads and appends the next page of the user's reviews.
	 */
	const loadMore = useCallback(async () => {
		if (!token || loading || loadingMore) return;
		if (pagination.page + 1 >= pagination.totalPages) return;

		const requestId = requestIdRef.current + 1;
		requestIdRef.current = requestId;
		const nextPageParams = normalizePageParams({
			page: pagination.page + 1,
			size: pagination.size,
		});
		const activeErrorHandler = errorHandlerRef.current;

		activeErrorHandler?.clearLastError?.();
		setLoadingMore(true);
		setLoadMoreError(null);

		try {
			const result = await productFacade.getMyReviews(
				token,
				nextPageParams,
				activeErrorHandler
			);

			if (requestId !== requestIdRef.current) return;

			if (result) {
				setReviews((previousReviews) => [
					...previousReviews,
					...getPageContent(result),
				]);
				setPagination(getPageMeta(result));
			} else {
				setLoadMoreError(getLoadError(activeErrorHandler, tRef.current));
			}
		} catch (err) {
			if (requestId !== requestIdRef.current) return;

			setLoadMoreError(getLoadError(activeErrorHandler, tRef.current));
			console.error('Error loading more of my reviews:', err);
		} finally {
			if (requestId === requestIdRef.current) {
				setLoadingMore(false);
			}
		}
	}, [
		token,
		loading,
		loadingMore,
		pagination.page,
		pagination.size,
		pagination.totalPages,
	]);

	/**
	 * Reloads the first page after a failed load.
	 */
	const retry = useCallback(() => loadFirstPage(), [loadFirstPage]);

	return {
		reviews,
		pagination,
		loading,
		loadingMore,
		error,
		loadMoreError,
		loadMore,
		retry,
	};
};
