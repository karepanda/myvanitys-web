/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { VanitysContext } from '../../context';
import { UserProfile } from '../../components/UserProfile/UserProfile';

vi.mock('react-i18next', async (importOriginal) => {
	const actual = await importOriginal();
	const copy = {
		'userProfile.title': 'Profile',
		'userProfile.close': 'Close profile',
		'userProfile.goToVanity': 'Go to My Vanity’s',
		'userProfile.createProduct': 'Create Product',
		'userProfile.myReviews.button': 'My reviews',
		'userProfile.logout': 'Log out',
		'legal.ariaLabel': 'Legal information',
		'legal.privacyPolicyLink': 'Privacy Policy',
		'legal.termsOfUseLink': 'Terms of Use',
		'language.label': 'Language',
		'language.es': 'Español',
		'language.en': 'English',
	};

	return {
		...actual,
		useTranslation: () => ({
			t: (key) => copy[key] ?? key,
			i18n: {
				language: 'en',
				resolvedLanguage: 'en',
				changeLanguage: vi.fn(),
			},
		}),
	};
});

const renderProfile = () => {
	const toggleUserProfile = vi.fn();
	const contextValue = {
		apiResponse: { user: { name: 'Visual Tester' } },
		toggleUserProfile,
		showUserProfile: true,
		logout: vi.fn(),
		toggleCreateProductPopup: vi.fn(),
	};

	render(
		<VanitysContext.Provider value={contextValue}>
			<MemoryRouter initialEntries={['/dashboard']}>
				<Routes>
					<Route path='/dashboard' element={<UserProfile />} />
					<Route path='/my-reviews' element={<div>My reviews page</div>} />
				</Routes>
			</MemoryRouter>
		</VanitysContext.Provider>
	);

	return { toggleUserProfile };
};

describe('UserProfile', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('renders the My reviews button without reviews', () => {
		renderProfile();

		expect(
			screen.getByRole('button', { name: 'My reviews' })
		).toBeInTheDocument();
		expect(
			screen.queryByRole('list', { name: 'Your reviews' })
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: 'Show more reviews' })
		).not.toBeInTheDocument();
	});

	it('closes the profile and navigates to /my-reviews when clicked', () => {
		const { toggleUserProfile } = renderProfile();

		fireEvent.click(screen.getByRole('button', { name: 'My reviews' }));

		expect(toggleUserProfile).toHaveBeenCalledTimes(1);
		expect(screen.getByText('My reviews page')).toBeInTheDocument();
	});
});
