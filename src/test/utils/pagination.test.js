import { describe, expect, it } from 'vitest';
import {
	DEFAULT_PAGE,
	DEFAULT_PAGE_SIZE,
	MAX_PAGE_SIZE,
	getPageContent,
	getPageMeta,
	normalizePageParams,
} from '../../utils/pagination';

describe('pagination utilities', () => {
	it('normalizes missing, invalid and out-of-range page parameters', () => {
		expect(normalizePageParams()).toEqual({
			page: DEFAULT_PAGE,
			size: DEFAULT_PAGE_SIZE,
		});
		expect(normalizePageParams({ page: -3, size: 0 })).toEqual({
			page: 0,
			size: 1,
		});
		expect(normalizePageParams({ page: '2', size: '500' })).toEqual({
			page: 2,
			size: MAX_PAGE_SIZE,
		});
		expect(normalizePageParams({ page: 1.9, size: 2.9 })).toEqual({
			page: 1,
			size: 2,
		});
	});

	it('reads content from page envelopes and legacy arrays', () => {
		const products = [{ id: '1' }, { id: '2' }];

		expect(getPageContent(products)).toBe(products);
		expect(getPageContent({ content: products })).toBe(products);
		expect(getPageContent({ products })).toBe(products);
		expect(getPageContent({ content: [] })).toEqual([]);
		expect(getPageContent(null)).toEqual([]);
		expect(getPageContent(undefined)).toEqual([]);
	});

	it('returns page metadata for envelopes and legacy arrays', () => {
		expect(
			getPageMeta({
				content: [],
				page: 2,
				size: 50,
				totalElements: 101,
				totalPages: 3,
			})
		).toEqual({
			page: 2,
			size: 50,
			totalElements: 101,
			totalPages: 3,
		});

		expect(getPageMeta([{ id: '1' }])).toEqual({
			page: 0,
			size: 1,
			totalElements: 1,
			totalPages: 1,
		});
		expect(getPageMeta([])).toEqual({
			page: 0,
			size: 0,
			totalElements: 0,
			totalPages: 0,
		});
	});
});
