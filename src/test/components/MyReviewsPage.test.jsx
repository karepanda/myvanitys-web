/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { VanitysContext } from '../../context';
import { MyReviewsPage } from '../../components/MyReviewsPage/MyReviewsPage';

vi.mock('react-i18next', async (importOriginal) => {
	const actual = await importOriginal();
	const copy = {
		'userProfile.myReviews.title': 'My reviews',
		'userProfile.myReviews.back': 'Back',
	};

	return {
		...actual,
		useTranslation: () => ({
			t: (key) => copy[key] ?? key,
		}),
	};
});

vi.mock('../../components/MyReviewsPage/MyReviews', () => ({
	MyReviews: ({ token }) => <div>Reviews for {token}</div>,
}));

const renderPage = () =>
	render(
		<VanitysContext.Provider value={{ userToken: 'token-1' }}>
			<MemoryRouter initialEntries={['/my-reviews']}>
				<MyReviewsPage />
			</MemoryRouter>
		</VanitysContext.Provider>
	);

describe('MyReviewsPage', () => {
	it('renders a single page title and a back link to the dashboard', () => {
		renderPage();

		expect(
			screen.getByRole('heading', { level: 1, name: 'My reviews' })
		).toBeInTheDocument();
		expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
		expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
			'href',
			'/dashboard'
		);
	});

	it('passes the context token to the reviews list', () => {
		renderPage();

		expect(screen.getByText('Reviews for token-1')).toBeInTheDocument();
	});
});
