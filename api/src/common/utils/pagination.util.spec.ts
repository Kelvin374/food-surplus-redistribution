import { describe, expect, it } from '@jest/globals';
import {
  buildPaginationMeta,
  isUniqueConstraintError,
  paginated,
} from './pagination.util.js';

describe('pagination utilities', () => {
  it('builds metadata for pages', () => {
    expect(buildPaginationMeta(25, 2, 20)).toEqual({
      page: 2,
      limit: 20,
      total: 25,
      totalPages: 2,
      hasNextPage: false,
      hasPreviousPage: true,
    });
  });

  it('paginates items', () => {
    expect(paginated([1, 2], 2, 1, 2)).toEqual({
      items: [1, 2],
      meta: expect.objectContaining({ total: 2 }),
    });
  });

  it('detects Prisma unique constraint errors', () => {
    expect(isUniqueConstraintError({ code: 'P2002' })).toBe(true);
    expect(isUniqueConstraintError({ code: 'P2003' })).toBe(false);
  });
});
