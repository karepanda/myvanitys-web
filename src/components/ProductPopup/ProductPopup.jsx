import { useContext, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import './ProductPopup.css';
import { IoClose } from 'react-icons/io5';
import { FaRegStar } from 'react-icons/fa';
import { FaStar } from 'react-icons/fa6';
import { FiImage } from 'react-icons/fi';
import { VanitysContext } from '../../context/index';
import { useReviews } from '../../hooks';
import { getCategoryLabel, getCategoryName, getSafeHexColor } from '../../utils/dashboardProducts';
import { getProductImage } from '../../utils/productImages';

const categoryClass = (category) =>
	String(category || 'other').toLowerCase().replace(/[^a-z0-9]+/g, '-');

const ProductPopup = () => {
	const { t } = useTranslation('products');
	const {
		toggleProductPopup,
		selectedProduct,
		handleAddToVanity,
		isAdding,
		isAuthenticated,
		toggleCreateReviewPopup,
		userToken,
		toggleModalLogin,
	} = useContext(VanitysContext);

	const {
		reviews,
		pagination,
		loading: reviewsLoading,
		loadingMore: reviewsLoadingMore,
		error: reviewsError,
		loadMoreError: reviewsLoadMoreError,
		loadReviews,
		loadMoreReviews,
	} = useReviews(selectedProduct?.id, userToken);

	useEffect(() => {
		if (selectedProduct?.id && userToken) loadReviews();
	}, [selectedProduct?.id, userToken, loadReviews]);

	if (!selectedProduct) return null;

	const displayReviews = reviews;
	const hasMoreReviews = pagination.page + 1 < pagination.totalPages;
	const category = getCategoryName(selectedProduct);
	const color = getSafeHexColor(selectedProduct.colorHex);
	const productImage = getProductImage(selectedProduct);

	const handleGuestLogin = () => {
		toggleProductPopup();
		toggleModalLogin?.();
	};

	return (
		<>
			<div className='productPopup'>
				<section className={`productPopup__header productPopup__header--${categoryClass(category)}`}>
					<div>
						{category && <span className='productPopup__category'>{getCategoryLabel(category)}</span>}
						<h1 className='productPopup__header--title'>{selectedProduct.name}</h1>
						<p>{selectedProduct.brand}</p>
					</div>
					<button type='button' className='productPopup__header--close' onClick={() => toggleProductPopup()} aria-label={t('popup.close')}>
						<IoClose aria-hidden='true' />
					</button>
				</section>
				<section className={`productPopup__visual productPopup__visual--${categoryClass(category)}`}>
					<div className={`productPopup__image${productImage ? '' : ' productPopup__image--empty'}`}>
						{productImage ? (
							<img src={productImage} alt={t('card.photoAlt', { name: selectedProduct.name })} />
						) : (
							<FiImage aria-hidden='true' />
						)}
					</div>
				</section>
				<section className='productPopup__color'>
					<svg viewBox='0 0 64 64' role='img' aria-label={t('popup.colorAria', { color })}><circle cx='32' cy='32' r='29' fill={color} /></svg>
					<div><span>{t('popup.color')}</span></div> {/* TODO: Add color name if available */}
				</section>

				<section className='productPopup__reviews'>
					{!userToken ? (
						<div className='productPopup__reviews--guest'>
							<p>{t('popup.reviews.guest')}</p>
							<button
								type='button'
								className='productPopup__reviews--login'
								onClick={handleGuestLogin}
							>
								{t('popup.reviews.login')}
							</button>
						</div>
					) : reviewsLoading ? (
						<p className='productPopup__reviews--loading'>
							{t('popup.reviews.loading')}
						</p>
					) : reviewsError ? (
						<div
							className='productPopup__reviews--error'
							role='alert'
						>
							<p>{reviewsError || t('popup.reviews.error')}</p>
							<button
								type='button'
								onClick={() => loadReviews()}
							>
								{t('popup.reviews.retry')}
							</button>
						</div>
					) : displayReviews.length > 0 ? (
						<>
							<p className='productPopup__reviews--count'>
								{t('popup.reviews.count', {
									count: pagination.totalElements,
									loaded: displayReviews.length,
									total: pagination.totalElements,
								})}
							</p>
							{displayReviews.map((review) => (
								<div
									key={review.id}
									className='productPopup__reviews--one'
								>
									<div className='productPopup__reviews--stars'>
										{Array.from({ length: 5 }, (_, i) => (
											<span key={i}>
											{i < (review.rating || review.stars || 0) ? (
													<FaStar size={20} />
												) : (
													<FaRegStar size={20} />
												)}
											</span>
										))}
									</div>
									<p className='productPopup__reviews--text'>
										{review.comment}
									</p>
									{review.createdAt && (
										<p className='productPopup__reviews--date'>
											{new Date(review.createdAt).toLocaleDateString()}
										</p>
									)}
								</div>
							))}
							{hasMoreReviews && (
								<div className='productPopup__reviews--more'>
									{reviewsLoadMoreError && (
										<p
											className='productPopup__reviews--moreError'
											role='alert'
										>
											{reviewsLoadMoreError}
										</p>
									)}
									<button
										type='button'
										className='productPopup__reviews--moreButton'
										onClick={loadMoreReviews}
										disabled={reviewsLoadingMore}
									>
										{reviewsLoadingMore
											? t('popup.reviews.loadingMore')
											: reviewsLoadMoreError
												? t('popup.reviews.retry')
												: t('popup.reviews.showMore')}
									</button>
								</div>
							)}
						</>
					) : (
						<div className='productPopup__reviews--noReviews'>
							<p>{t('popup.reviews.empty')}</p>
							{isAuthenticated && (
								<p className='productPopup__reviews--encouragement'>
									{t('popup.reviews.encouragement')}
								</p>
							)}
						</div>
					)}
				</section>

				<section className='productPopup__add'>
					{!selectedProduct.inUserCollection ? (
						<button
							className='productPopup__add--button'
							onClick={() => {
								handleAddToVanity(selectedProduct);
								toggleProductPopup();
							}}
							disabled={isAdding}
						>
							{t('popup.actions.add')}
						</button>
					) : (
						<button
							onClick={() => {
								toggleProductPopup();
								toggleCreateReviewPopup(selectedProduct.id);
							}}
							className='productPopup__add--buttonReview'
						>
							{t('popup.actions.writeReview')}
						</button>
					)}
				</section>
			</div>
		</>
	);
};

export { ProductPopup };
