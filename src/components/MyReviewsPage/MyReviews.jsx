import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { FaRegStar } from 'react-icons/fa';
import { FaStar } from 'react-icons/fa6';
import { FiImage } from 'react-icons/fi';
import { useMyReviews } from '../../hooks';
import './MyReviews.css';

const MyReviews = ({ token }) => {
	const { t, i18n } = useTranslation('common');
	const {
		reviews,
		pagination,
		loading,
		loadingMore,
		error,
		loadMoreError,
		loadMore,
		retry,
	} = useMyReviews(token);

	const hasMore = pagination.page + 1 < pagination.totalPages;
	const dateFormatter = new Intl.DateTimeFormat(i18n.language, {
		dateStyle: 'medium',
	});

	const formatDate = (value) => {
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return '';
		return dateFormatter.format(date);
	};

	return (
		<section
			className='myReviews'
			aria-label={t('userProfile.myReviews.title')}
		>
			{!loading && !error && reviews.length > 0 && (
				<p className='myReviews__count'>
					{t('userProfile.myReviews.count', {
						loaded: reviews.length,
						total: pagination.totalElements,
					})}
				</p>
			)}

			{loading ? (
				<p className='myReviews__status' role='status'>
					{t('userProfile.myReviews.loading')}
				</p>
			) : error ? (
				<div className='myReviews__error' role='alert'>
					<p>{error}</p>
					<button
						type='button'
						className='myReviews__retry'
						onClick={retry}
					>
						{t('userProfile.myReviews.retry')}
					</button>
				</div>
			) : reviews.length === 0 ? (
				<p className='myReviews__empty'>
					{t('userProfile.myReviews.empty')}
				</p>
			) : (
				<>
					<ul
						className='myReviews__list'
						aria-label={t('userProfile.myReviews.listLabel')}
					>
						{reviews.map((review) => (
							<li key={review.id} className='myReviews__item'>
								<div className='myReviews__image'>
									{review.productImageUrl ? (
										<img
											src={review.productImageUrl}
											alt={t('userProfile.myReviews.imageAlt', {
												name: review.productName,
											})}
										/>
									) : (
										<FiImage
											role='img'
											aria-label={t('userProfile.myReviews.noImage')}
										/>
									)}
								</div>
								<div className='myReviews__content'>
									<div className='myReviews__product'>
										<h3 className='myReviews__productName'>
											{review.productName}
										</h3>
										<p className='myReviews__brand'>
											{review.productBrand}
										</p>
									</div>
									<div className='myReviews__meta'>
										<div
											className='myReviews__stars'
											role='img'
											aria-label={t(
												'userProfile.myReviews.rating',
												{ rating: review.rating }
											)}
										>
											{Array.from(
												{ length: 5 },
												(_, index) =>
													index < (review.rating || 0) ? (
														<FaStar
															key={index}
															size={16}
															aria-hidden='true'
														/>
													) : (
														<FaRegStar
															key={index}
															size={16}
															aria-hidden='true'
														/>
													)
											)}
										</div>
										{review.createdAt && (
											<time
												className='myReviews__date'
												dateTime={review.createdAt}
											>
												{formatDate(review.createdAt)}
											</time>
										)}
									</div>
									<p className='myReviews__comment'>
										{review.comment}
									</p>
								</div>
							</li>
						))}
					</ul>

					{hasMore && (
						<div className='myReviews__more'>
							{loadMoreError && (
								<p
									className='myReviews__moreError'
									role='alert'
								>
									{loadMoreError}
								</p>
							)}
							<button
								type='button'
								className='myReviews__moreButton'
								onClick={loadMore}
								disabled={loadingMore}
							>
								{loadingMore
									? t('userProfile.myReviews.loadingMore')
									: loadMoreError
										? t('userProfile.myReviews.retry')
										: t('userProfile.myReviews.showMore')}
							</button>
						</div>
					)}
				</>
			)}
		</section>
	);
};

MyReviews.propTypes = {
	token: PropTypes.string,
};

export { MyReviews };
