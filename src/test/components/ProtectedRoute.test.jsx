/**
 * @vitest-environment jsdom
 */
import 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { VanitysContext } from '../../context';
import { ProtectedRoute } from '../../components/ProtectedRoute/ProtectedRoute';

const renderProtectedRoute = (contextValue, initialEntry = '/dashboard') => render(
	<VanitysContext.Provider value={contextValue}>
		<MemoryRouter initialEntries={[initialEntry]}>
			<Routes>
				<Route path='/' element={<div>Public home</div>} />
				<Route
					path='/dashboard'
					element={(
						<ProtectedRoute>
							<div>Private dashboard</div>
						</ProtectedRoute>
					)}
				/>
				<Route
					path='/my-reviews'
					element={(
						<ProtectedRoute>
							<div>Private my reviews</div>
						</ProtectedRoute>
					)}
				/>
			</Routes>
		</MemoryRouter>
	</VanitysContext.Provider>
);

describe('ProtectedRoute', () => {
	it('renders nothing while authentication is initializing', () => {
		const { container } = renderProtectedRoute({
			authInitialized: false,
			isAuthenticated: false,
		});

		expect(container).toBeEmptyDOMElement();
	});

	it('redirects unauthenticated users to the home page', () => {
		renderProtectedRoute({
			authInitialized: true,
			isAuthenticated: false,
		});

		expect(screen.getByText('Public home')).toBeInTheDocument();
		expect(screen.queryByText('Private dashboard')).not.toBeInTheDocument();
	});

	it('renders protected content for authenticated users', () => {
		renderProtectedRoute({
			authInitialized: true,
			isAuthenticated: true,
		});

		expect(screen.getByText('Private dashboard')).toBeInTheDocument();
	});

	it('redirects unauthenticated users away from /my-reviews like /dashboard', () => {
		renderProtectedRoute(
			{
				authInitialized: true,
				isAuthenticated: false,
			},
			'/my-reviews'
		);

		expect(screen.getByText('Public home')).toBeInTheDocument();
		expect(screen.queryByText('Private my reviews')).not.toBeInTheDocument();
	});

	it('renders my reviews for authenticated users', () => {
		renderProtectedRoute(
			{
				authInitialized: true,
				isAuthenticated: true,
			},
			'/my-reviews'
		);

		expect(screen.getByText('Private my reviews')).toBeInTheDocument();
	});
});
