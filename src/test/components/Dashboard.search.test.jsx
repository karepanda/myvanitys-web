/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { VanitysContext } from '../../context';
import { Dashboard } from '../../components/Dashboard/Dashboard';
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
		searchProducts: vi.fn(),
	},
}));

vi.mock('../../services/analytics/googleAnalytics', () => ({
	trackEvent: vi.fn(),
}));

vi.mock('../../hooks', async (importOriginal) => {
	const actual = await importOriginal();

	return {
		...actual,
		useFetchUserProducts: () => ({
			products: [],
			error: null,
			loading: false,
		}),
		usePublicProducts: () => ({
			publicProducts: [],
			loading: false,
			error: null,
			hasLoaded: false,
			loadPublicProducts: vi.fn(),
		}),
	};
});

const apiResponse = { token: 'token-1', user: { id: 'user-1' } };

const errorHandler = {
	clearLastError: vi.fn(),
	getLastError: vi.fn(() => null),
	handleApiError: vi.fn(),
	showNetworkError: vi.fn(),
};

const Harness = ({ children }) => {
	const [searchText, setSearchText] = useState('');

	const contextValue = {
		apiResponse,
		authInitialized: true,
		errorHandler,
		searchText,
		setSearchText,
		handleSearch: (event) => setSearchText(event.target.value),
		showCreateProductPopup: false,
		showCreateReviewPopup: false,
		toggleCreateReviewPopup: vi.fn(),
		reviewProductId: null,
		showProductPopup: false,
		toggleProductPopup: vi.fn(),
		showUserProfile: false,
		showNotification: false,
		handleAddToVanity: vi.fn(),
		isAdding: false,
		deleteProduct: vi.fn(),
	};

	return (
		<VanitysContext.Provider value={contextValue}>
			{children}
		</VanitysContext.Provider>
	);
};

const renderDashboard = (initialEntry = '/dashboard?mode=search') =>
	render(
		<Harness>
			<MemoryRouter initialEntries={[initialEntry]}>
				<Dashboard />
			</MemoryRouter>
		</Harness>
	);

describe('Dashboard search request hygiene', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		errorHandler.getLastError.mockReturnValue(null);
		productFacade.searchProducts.mockResolvedValue([]);
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('does not search while typing alone', async () => {
		renderDashboard();
		const input = screen.getByRole('searchbox');

		fireEvent.change(input, { target: { value: 'l' } });
		fireEvent.change(input, { target: { value: 'li' } });
		fireEvent.change(input, { target: { value: 'lip' } });

		await act(async () => {
			vi.advanceTimersByTime(1000);
		});

		expect(productFacade.searchProducts).not.toHaveBeenCalled();
	});

	it('does not search for a short query on submit', async () => {
		renderDashboard();
		const input = screen.getByRole('searchbox');

		fireEvent.change(input, { target: { value: 'a' } });

		await act(async () => {
			fireEvent.submit(screen.getByRole('search'));
		});

		expect(productFacade.searchProducts).not.toHaveBeenCalled();
	});

	it('searches immediately on explicit submit', async () => {
		renderDashboard();
		const input = screen.getByRole('searchbox');

		fireEvent.change(input, { target: { value: 'lip' } });

		await act(async () => {
			fireEvent.submit(screen.getByRole('search'));
		});

		expect(productFacade.searchProducts).toHaveBeenCalledTimes(1);
		expect(productFacade.searchProducts.mock.calls[0][1]).toBe('lip');
	});

	it('searches when the URL q parameter changes', async () => {
		await act(async () => {
			renderDashboard('/dashboard?mode=search&q=lip');
		});

		expect(productFacade.searchProducts).toHaveBeenCalledTimes(1);
		expect(productFacade.searchProducts.mock.calls[0][1]).toBe('lip');
	});
});
