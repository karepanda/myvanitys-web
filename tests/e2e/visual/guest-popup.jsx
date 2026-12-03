import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import '/src/index.css';
import i18n from '/src/i18n/config';
import { VanitysContext } from '/src/context/index.jsx';
import { ProductPopup } from '/src/components/ProductPopup/ProductPopup.jsx';

const contextValue = {
	toggleProductPopup: () => {
		window.__guestPopupClosed = true;
	},
	selectedProduct: {
		id: 'guest-product',
		name: 'Guest product',
		brand: 'Guest brand',
		colorHex: '#ff0000',
		inUserCollection: true,
	},
	handleAddToVanity: () => {},
	isAdding: false,
	isAuthenticated: false,
	toggleCreateReviewPopup: () => {},
	userToken: null,
	toggleModalLogin: () => {
		window.__loginRequested = true;
	},
	errorHandler: {
		handleApiError: () => {},
		showNetworkError: () => {},
		showGenericError: () => {},
		clearLastError: () => {},
		getLastError: () => null,
	},
};

createRoot(document.getElementById('root')).render(
	<I18nextProvider i18n={i18n}>
		<VanitysContext.Provider value={contextValue}>
			<ProductPopup />
		</VanitysContext.Provider>
	</I18nextProvider>
);
