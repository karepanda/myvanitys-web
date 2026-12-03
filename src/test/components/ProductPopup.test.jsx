/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react';
import { VanitysContext } from '../../context';
import { ProductPopup } from '../../components/ProductPopup/ProductPopup';
import { productFacade } from '../../services/product/productFacade';

const { translate } = vi.hoisted(() => ({
	translate: (key) => key,
}));

vi.mock('react-i18next', async (importOriginal) => {
	const actual = await importOriginal();

	return {
		...actual,
		useTranslation: () => ({ t: translate }),
	};
});

vi.mock('../../services/product/productFacade', () => ({
	productFacade: {
		getProductReviews: vi.fn(),
		addReviewToProduct: vi.fn(),
		updateReview: vi.fn(),
		deleteReview: vi.fn(),
	},
}));

const selectedProduct = {
	id: 'product-1',
	name: 'Test product',
	brand: 'Test brand',
	colorHex: '#ff0000',
	inUserCollection: false,
};

const errorHandler = { handleApiError: vi.fn() };

const renderPopup = (overrides = {}) => {
	const contextValue = {
		toggleProductPopup: vi.fn(),
		selectedProduct,
		handleAddToVanity: vi.fn(),
		isAdding: false,
		isAuthenticated: false,
		toggleCreateReviewPopup: vi.fn(),
		userToken: null,
		toggleModalLogin: vi.fn(),
		...overrides,
	};

	render(
		<VanitysContext.Provider value={contextValue}>
			<ProductPopup />
		</VanitysContext.Provider>
	);

	return contextValue;
};

describe('ProductPopup guest reviews', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('does not request reviews without a token and shows the login message', () => {
		const contextValue = renderPopup();

		expect(productFacade.getProductReviews).not.toHaveBeenCalled();
		expect(screen.getByText('popup.reviews.guest')).toBeInTheDocument();
		expect(screen.queryByText('popup.reviews.empty')).not.toBeInTheDocument();

		fireEvent.click(screen.getByText('popup.reviews.login'));

		expect(contextValue.toggleProductPopup).toHaveBeenCalled();
		expect(contextValue.toggleModalLogin).toHaveBeenCalled();
	});
});

describe('ProductPopup review pagination', () => {
	const firstPage = {
		content: [{ id: 'review-1', rating: 5, comment: 'First review' }],
		page: 0,
		size: 20,
		totalElements: 2,
		totalPages: 2,
	};
	const secondPage = {
		content: [{ id: 'review-2', rating: 4, comment: 'Second review' }],
		page: 1,
		size: 20,
		totalElements: 2,
		totalPages: 2,
	};

	const renderAuthenticated = () =>
		renderPopup({
			userToken: 'token-1',
			isAuthenticated: true,
			errorHandler,
		});

	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('shows and appends the next page, then hides the button', async () => {
		let resolveSecond;
		const secondPageRequest = new Promise((resolve) => {
			resolveSecond = resolve;
		});
		productFacade.getProductReviews
			.mockResolvedValueOnce(firstPage)
			.mockImplementationOnce(() => secondPageRequest);

		renderAuthenticated();

		expect(await screen.findByText('First review')).toBeInTheDocument();
		expect(screen.getByText('popup.reviews.count')).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole('button', { name: 'popup.reviews.showMore' })
		);

		await waitFor(() => {
			expect(
				screen.getByRole('button', {
					name: 'popup.reviews.loadingMore',
				})
			).toBeDisabled();
		});

		await act(async () => {
			resolveSecond(secondPage);
			await secondPageRequest;
		});

		expect(await screen.findByText('Second review')).toBeInTheDocument();
		expect(screen.getByText('First review')).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: 'popup.reviews.showMore' })
		).not.toBeInTheDocument();
		expect(productFacade.getProductReviews).toHaveBeenLastCalledWith(
			'token-1',
			'product-1',
			{ page: 1, size: 20 },
			errorHandler
		);
	});

	it('hides the button when only one page is available', async () => {
		productFacade.getProductReviews.mockResolvedValueOnce({
			content: [{ id: 'only', rating: 5, comment: 'Only review' }],
			page: 0,
			size: 20,
			totalElements: 1,
			totalPages: 1,
		});

		renderAuthenticated();

		expect(await screen.findByText('Only review')).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: 'popup.reviews.showMore' })
		).not.toBeInTheDocument();
	});

	it('keeps loaded reviews when loading the next page fails', async () => {
		productFacade.getProductReviews
			.mockResolvedValueOnce(firstPage)
			.mockResolvedValueOnce(null);

		renderAuthenticated();

		expect(await screen.findByText('First review')).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole('button', { name: 'popup.reviews.showMore' })
		);

		await waitFor(() => {
			expect(screen.getByText('errors.loadFailed')).toBeInTheDocument();
		});

		expect(screen.getByText('First review')).toBeInTheDocument();
		expect(
			screen.getByRole('button', { name: 'popup.reviews.retry' })
		).toBeInTheDocument();
		expect(screen.queryByText('popup.reviews.empty')).not.toBeInTheDocument();
	});
});
