/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { VanitysContext } from '../../context';
import { ProductPopup } from '../../components/ProductPopup/ProductPopup';
import { productFacade } from '../../services/product/productFacade';

vi.mock('react-i18next', async (importOriginal) => {
	const actual = await importOriginal();

	return {
		...actual,
		useTranslation: () => ({ t: (key) => key }),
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
