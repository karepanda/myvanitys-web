import { describe, expect, it, vi } from 'vitest';
import {
	MAX_PAGES,
	MAX_PAGE_SIZE,
	fetchAllPages,
} from '../../utils/pagination';

const pageOf = (content, page, totalPages) => ({
	content,
	page,
	size: MAX_PAGE_SIZE,
	totalElements: content.length,
	totalPages,
});

describe('fetchAllPages', () => {
	it('returns an empty list for an empty page envelope', async () => {
		const fetchPage = vi.fn().mockResolvedValue(pageOf([], 0, 0));

		const result = await fetchAllPages(fetchPage);

		expect(fetchPage).toHaveBeenCalledTimes(1);
		expect(fetchPage).toHaveBeenCalledWith(0, MAX_PAGE_SIZE);
		expect(result).toEqual({ items: [], truncated: false });
	});

	it('returns a single page', async () => {
		const products = [{ id: '1' }, { id: '2' }];
		const fetchPage = vi.fn().mockResolvedValue(pageOf(products, 0, 1));

		const result = await fetchAllPages(fetchPage);

		expect(fetchPage).toHaveBeenCalledTimes(1);
		expect(result).toEqual({ items: products, truncated: false });
	});

	it('concatenates pages sequentially in order', async () => {
		const pages = [
			pageOf([{ id: '1' }], 0, 3),
			pageOf([{ id: '2' }], 1, 3),
			pageOf([{ id: '3' }], 2, 3),
		];
		const fetchPage = vi.fn((page) => Promise.resolve(pages[page]));

		const result = await fetchAllPages(fetchPage);

		expect(fetchPage).toHaveBeenNthCalledWith(1, 0, MAX_PAGE_SIZE);
		expect(fetchPage).toHaveBeenNthCalledWith(2, 1, MAX_PAGE_SIZE);
		expect(fetchPage).toHaveBeenNthCalledWith(3, 2, MAX_PAGE_SIZE);
		expect(result.items.map((item) => item.id)).toEqual(['1', '2', '3']);
		expect(result.truncated).toBe(false);
	});

	it('stops at the page cap and reports truncation', async () => {
		const fetchPage = vi.fn((page) =>
			Promise.resolve(pageOf([{ id: String(page) }], page, 12))
		);

		const result = await fetchAllPages(fetchPage);

		expect(fetchPage).toHaveBeenCalledTimes(MAX_PAGES);
		expect(result.items).toHaveLength(MAX_PAGES);
		expect(result.truncated).toBe(true);
	});

	it('propagates a failed page instead of returning partial data', async () => {
		const fetchPage = vi
			.fn()
			.mockResolvedValueOnce(pageOf([{ id: '1' }], 0, 3))
			.mockResolvedValueOnce(pageOf([{ id: '2' }], 1, 3))
			.mockResolvedValueOnce(null);

		await expect(fetchAllPages(fetchPage)).rejects.toThrow(
			'Failed to load page 2'
		);
		expect(fetchPage).toHaveBeenCalledTimes(3);
	});

	it('treats a missing totalPages value as a single page', async () => {
		const products = [{ id: '1' }];
		const fetchPage = vi.fn().mockResolvedValue({
			content: products,
			page: 0,
			size: MAX_PAGE_SIZE,
			totalElements: 1,
		});

		const result = await fetchAllPages(fetchPage);

		expect(fetchPage).toHaveBeenCalledTimes(1);
		expect(result).toEqual({ items: products, truncated: false });
	});

	it('does not request any page when the signal is already aborted', async () => {
		const controller = new AbortController();
		controller.abort();
		const fetchPage = vi.fn();

		await expect(
			fetchAllPages(fetchPage, { signal: controller.signal })
		).rejects.toMatchObject({ name: 'AbortError' });
		expect(fetchPage).not.toHaveBeenCalled();
	});

	it('stops requesting further pages when the signal is aborted mid-flight', async () => {
		const controller = new AbortController();
		let resolveFirst;
		const fetchPage = vi
			.fn()
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveFirst = resolve;
					})
			)
			.mockResolvedValue(pageOf([{ id: '2' }], 1, 3));

		const promise = fetchAllPages(fetchPage, {
			signal: controller.signal,
		});

		controller.abort();
		resolveFirst(pageOf([{ id: '1' }], 0, 3));

		await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
		expect(fetchPage).toHaveBeenCalledTimes(1);
	});

	it('treats a legacy plain array as a single page', async () => {
		const products = [{ id: '1' }, { id: '2' }];
		const fetchPage = vi.fn().mockResolvedValue(products);

		const result = await fetchAllPages(fetchPage);

		expect(fetchPage).toHaveBeenCalledTimes(1);
		expect(result).toEqual({ items: products, truncated: false });
	});
});
