export const DEFAULT_PAGE = 0;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const MAX_PAGES = 10;

const toInteger = (value) => {
	if (typeof value === 'number' && Number.isFinite(value)) {
		return Math.trunc(value);
	}

	if (typeof value === 'string' && value.trim() !== '') {
		const parsed = Number(value);
		if (Number.isFinite(parsed)) return Math.trunc(parsed);
	}

	return null;
};

export const normalizePageParams = (params = {}) => {
	const page = toInteger(params?.page);
	const size = toInteger(params?.size);

	return {
		page: page === null ? DEFAULT_PAGE : Math.max(DEFAULT_PAGE, page),
		size:
			size === null
				? DEFAULT_PAGE_SIZE
				: Math.min(MAX_PAGE_SIZE, Math.max(1, size)),
	};
};

export const getPageContent = (value) => {
	if (Array.isArray(value)) return value;
	if (Array.isArray(value?.content)) return value.content;
	if (Array.isArray(value?.products)) return value.products;
	return [];
};

export const getPageMeta = (value) => {
	if (Array.isArray(value)) {
		return {
			page: DEFAULT_PAGE,
			size: value.length,
			totalElements: value.length,
			totalPages: value.length > 0 ? 1 : 0,
		};
	}

	const page = toInteger(value?.page);
	const size = toInteger(value?.size);
	const totalElements = toInteger(value?.totalElements);
	const totalPages = toInteger(value?.totalPages);

	return {
		page: page === null ? DEFAULT_PAGE : Math.max(DEFAULT_PAGE, page),
		size: size === null ? DEFAULT_PAGE_SIZE : Math.max(1, size),
		totalElements:
			totalElements === null ? 0 : Math.max(0, totalElements),
		totalPages: totalPages === null ? 0 : Math.max(0, totalPages),
	};
};

const createAbortError = () => {
	if (typeof DOMException !== 'undefined') {
		return new DOMException('The operation was aborted.', 'AbortError');
	}

	const error = new Error('The operation was aborted.');
	error.name = 'AbortError';
	return error;
};

export const fetchAllPages = async (fetchPage, options = {}) => {
	const signal = options?.signal;
	const items = [];
	let page = 0;
	let totalPages = 1;

	while (page < MAX_PAGES) {
		if (signal?.aborted) {
			throw createAbortError();
		}

		const response = await fetchPage(page, MAX_PAGE_SIZE);

		if (signal?.aborted) {
			throw createAbortError();
		}

		if (response === null || response === undefined) {
			throw new Error(`Failed to load page ${page}`);
		}

		if (Array.isArray(response)) {
			items.push(...response);
			return { items, truncated: false };
		}

		items.push(...getPageContent(response));

		if (page === 0) {
			const { totalPages: reportedTotalPages } = getPageMeta(response);
			totalPages =
				Number.isInteger(reportedTotalPages) && reportedTotalPages > 0
					? reportedTotalPages
					: 1;
		}

		page += 1;

		if (page >= totalPages) {
			return { items, truncated: false };
		}
	}

	return { items, truncated: true };
};
