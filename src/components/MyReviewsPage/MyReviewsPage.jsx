import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { VanitysContext } from '../../context';
import { MyReviews } from './MyReviews';
import './MyReviewsPage.css';

const MyReviewsPage = () => {
	const { t } = useTranslation('common');
	const { userToken } = useContext(VanitysContext);

	return (
		<div className='dashboardShell'>
			<main className='dashboard'>
				<header className='dashboard__welcome myReviewsPage__header'>
					<div>
						<h1>{t('userProfile.myReviews.title')}</h1>
					</div>
					<Link className='myReviewsPage__back' to='/dashboard'>
						{t('userProfile.myReviews.back')}
					</Link>
				</header>
				<MyReviews token={userToken} />
			</main>
		</div>
	);
};

export { MyReviewsPage };
