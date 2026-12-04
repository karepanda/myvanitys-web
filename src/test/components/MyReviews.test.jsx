/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MyReviews } from '../../components/MyReviewsPage/MyReviews';
import { useMyReviews } from '../../hooks';

vi.mock('../../hooks', () => ({
	useMyReviews: vi.fn(),
}));

vi.mock('react-i18next', async (importOriginal) => {
	const actual = await importOriginal();
	const copy = {
		'userProfile.myReviews.title': 'My reviews',
		'userProfile.myReviews.listLabel': 'Your reviews',
		'userProfile.myReviews.loading': 'Loading your reviews...',
		'userProfile.myReviews.empty':
			'You haven’t written any reviews yet. Reviews appear here after you add them from a product.',
		'userProfile.myReviews.retry': 'Try again',
		'userProfile.myReviews.showMore': 'Show more reviews',
		'userProfile.myReviews.loadingMore': 'Loading more...',
		'userProfile.myReviews.noImage': 'No product image available',
	};

	return {
		...actual,
		useTranslation: () => ({
			t: (key, options = {}) => {
				if (key === 'userProfile.myReviews.count') {
					return `${options.loaded} of ${options.total} reviews`;
				}
				if (key === 'userProfile.myReviews.imageAlt') {
					return `Image of ${options.name}`;
				}
				if (key === 'userProfile.myReviews.rating') {
					return `Rated ${options.rating} out of 5`;
				}

				return copy[key] ?? key;
			},
			i18n: { language: 'en' },
		}),
	};
});

const EMPTY_MESSAGE =
	'You haven’t written any reviews yet. Reviews appear here after you add them from a product.';

const review = {
	id: 'review-1',
	rating: 4,
	comment: 'Lovely finish',
	createdAt: '2026-08-15T12:00:00.000Z',
	productId: 'product-1',
	productName: 'Radiant Silk Foundation',
	productBrand: 'Lumière',
	productImageUrl: null,
};

const pagination = {
	page: 0,
	size: 20,
	totalElements: 1,
	totalPages: 1,
};

const createHookResult = (overrides = {}) => ({
	reviews: [],
	pagination: {
		page: 0,
		size: 20,
		totalElements: 0,
		totalPages: 0,
	},
	loading: false,
	loadingMore: false,
	error: null,
	loadMoreError: null,
	loadMore: vi.fn(),
	retry: vi.fn(),
	...overrides,
});

const renderMyReviews = (overrides = {}) => {
	const hookResult = createHookResult(overrides);
	useMyReviews.mockReturnValue(hookResult);
	const view = render(<MyReviews token='token-1' />);
	return { ...view, hookResult };
};

describe('MyReviews', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('shows a placeholder when the product image is null', () => {
		renderMyReviews({ reviews: [review], pagination });

		expect(
			screen.getByRole('img', { name: 'No product image available' })
		).toBeInTheDocument();
		expect(screen.queryByRole('img', { name: 'Image of Radiant Silk Foundation' }))
			.not.toBeInTheDocument();
	});

	it('shows product details, accessible rating, and the loaded count', () => {
		renderMyReviews({
			reviews: [
				review,
				{
					...review,
					id: 'review-2',
					rating: 5,
					productName: 'Luxe Eyeshadow Palette',
					comment: 'Blendable and soft',
				},
			],
			pagination: { ...pagination, totalElements: 5 },
		});

		expect(
			screen.getByRole('heading', { name: 'Radiant Silk Foundation' })
		).toBeInTheDocument();
		expect(screen.getAllByText('Lumière')).toHaveLength(2);
		expect(
			screen.getByRole('img', { name: 'Rated 4 out of 5' })
		).toBeInTheDocument();
		expect(screen.getByText('Lovely finish')).toBeInTheDocument();
		expect(screen.getByText('2 of 5 reviews')).toBeInTheDocument();
		expect(
			screen.getByRole('list', { name: 'Your reviews' })
		).toBeInTheDocument();
		expect(screen.getAllByRole('listitem')).toHaveLength(2);
	});

	it('shows the show-more button only when another page exists', () => {
		const { rerender } = renderMyReviews({
			reviews: [review],
			pagination,
		});

		expect(
			screen.queryByRole('button', { name: 'Show more reviews' })
		).not.toBeInTheDocument();

		useMyReviews.mockReturnValue(
			createHookResult({
				reviews: [review],
				pagination: { ...pagination, totalPages: 2 },
			})
		);
		rerender(<MyReviews token='token-1' />);

		expect(
			screen.getByRole('button', { name: 'Show more reviews' })
		).toBeInTheDocument();

		useMyReviews.mockReturnValue(
			createHookResult({ reviews: [review], pagination })
		);
		rerender(<MyReviews token='token-1' />);

		expect(
			screen.queryByRole('button', { name: 'Show more reviews' })
		).not.toBeInTheDocument();
	});

	it('calls loadMore when the show-more button is clicked', () => {
		const { hookResult } = renderMyReviews({
			reviews: [review],
			pagination: { ...pagination, totalPages: 2 },
		});

		fireEvent.click(
			screen.getByRole('button', { name: 'Show more reviews' })
		);

		expect(hookResult.loadMore).toHaveBeenCalledTimes(1);
	});

	it('shows the loading state and not the empty state', () => {
		renderMyReviews({ loading: true });

		expect(screen.getByRole('status')).toHaveTextContent(
			'Loading your reviews...'
		);
		expect(
			screen.queryByText(EMPTY_MESSAGE)
		).not.toBeInTheDocument();
	});

	it('shows the empty state for a genuinely empty page', () => {
		renderMyReviews();

		expect(
			screen.getByText(EMPTY_MESSAGE)
		).toBeInTheDocument();
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	it('shows an error with retry instead of the empty state', () => {
		const { hookResult } = renderMyReviews({ error: 'Could not load reviews' });

		expect(screen.getByRole('alert')).toHaveTextContent(
			'Could not load reviews'
		);
		expect(
			screen.queryByText(EMPTY_MESSAGE)
		).not.toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

		expect(hookResult.retry).toHaveBeenCalledTimes(1);
	});

	it('keeps the loaded reviews and offers retry when the next page fails', () => {
		const { hookResult } = renderMyReviews({
			reviews: [review],
			pagination: { ...pagination, totalPages: 2 },
			loadMoreError: 'Could not load more',
		});

		expect(screen.getByText('Lovely finish')).toBeInTheDocument();
		expect(screen.getByText('Could not load more')).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole('button', { name: 'Try again' })
		);

		expect(hookResult.loadMore).toHaveBeenCalledTimes(1);
	});
});
