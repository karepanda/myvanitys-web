// hooks/useReviews.js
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

export const useReviews = (productId, token) => {
  const { t } = useTranslation('reviews');
  const context = useContext(VanitysContext);
  const errorHandler = context?.errorHandler ?? null;
  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState(createEmptyPagination);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    requestIdRef.current += 1;
    setReviews([]);
    setPagination(createEmptyPagination());
    setError(null);
    setLoading(false);
  }, [productId]);

  /**
   * Loads a page of reviews for the product
   */
  const loadReviews = useCallback(async (params = {}) => {
    if (!productId || !token) return;

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const pageParams = normalizePageParams(params);

    errorHandler?.clearLastError?.();
    setLoading(true);
    setError(null);

    try {
      const result = await productFacade.getProductReviews(
        token,
        productId,
        pageParams,
        errorHandler
      );

      if (requestId !== requestIdRef.current) return;

      if (result) {
        setReviews(getPageContent(result));
        setPagination(getPageMeta(result));
      } else {
        setReviews([]);
        setError(
          errorHandler?.getLastError?.()?.message ||
            t('errors.loadFailed')
        );
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      setReviews([]);
      setError(
        errorHandler?.getLastError?.()?.message ||
          t('errors.loadFailed')
      );
      console.error('Error loading reviews:', err);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [productId, token, errorHandler, t]);

  /**
   * Adds a new review to the product
   */
  const addReview = useCallback(async (reviewData, reviewToken) => {
    if (!productId || !reviewToken) {
      throw new Error('Product ID and authentication token are required');
    }

    setSubmitting(true);
    setError(null);

    try {
      const result = await productFacade.addReviewToProduct(
        reviewToken,
        productId,
        reviewData,
        errorHandler
      );

      if (result) {
        // Reload reviews to get the updated list
        await loadReviews();
        return result;
      }
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.message || t('errors.creating');
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  }, [productId, errorHandler, loadReviews, t]);

  /**
   * Updates an existing review
   */
  const updateReview = useCallback(async (reviewId, reviewData, reviewToken) => {
    if (!productId || !reviewToken || !reviewId) {
      throw new Error('Product ID, review ID, and authentication token are required');
    }

    setSubmitting(true);
    setError(null);

    try {
      const result = await productFacade.updateReview(
        reviewToken,
        productId,
        reviewId,
        reviewData,
        errorHandler
      );

      if (result) {
        // Update the local state
        setReviews(prevReviews =>
          prevReviews.map(review =>
            review.id === reviewId ? { ...review, ...result } : review
          )
        );
        return result;
      }
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.message || t('errors.updating');
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  }, [productId, errorHandler, t]);

  /**
   * Deletes a review
   */
  const deleteReview = useCallback(async (reviewId, reviewToken) => {
    if (!productId || !reviewToken || !reviewId) {
      throw new Error('Product ID, review ID, and authentication token are required');
    }

    setSubmitting(true);
    setError(null);

    try {
      const success = await productFacade.deleteReview(
        reviewToken,
        productId,
        reviewId,
        errorHandler
      );

      if (success) {
        // Remove the review from local state
        setReviews(prevReviews =>
          prevReviews.filter(review => review.id !== reviewId)
        );
        setPagination(prevPagination => ({
          ...prevPagination,
          totalElements: Math.max(0, prevPagination.totalElements - 1),
        }));
        return true;
      }
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.message || t('errors.deleting');
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  }, [productId, errorHandler, t]);

  /**
   * Clears any existing error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    reviews,
    pagination,
    loading,
    submitting,
    error,
    loadReviews,
    addReview,
    updateReview,
    deleteReview,
    clearError,
  };
};
