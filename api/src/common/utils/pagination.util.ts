import {
  PaginationMetaDto,
  type PaginatedResult,
} from '../dto/pagination.dto.js';

export type { PaginatedResult };

export function getPagination(page: number, limit: number): {
  skip: number;
  take: number;
} {
  return { skip: (page - 1) * limit, take: limit };
}

export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number,
): PaginationMetaDto {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const meta = new PaginationMetaDto();
  meta.page = page;
  meta.limit = limit;
  meta.total = total;
  meta.totalPages = totalPages;
  meta.hasNextPage = page < totalPages;
  meta.hasPreviousPage = page > 1;
  return meta;
}

export function paginated<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  return { data: items, meta: buildPaginationMeta(total, page, limit) };
}

export function round(value: number, precision = 3): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

export function isUniqueConstraintError(
  error: unknown,
  field?: string,
): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: string; meta?: { target?: unknown } };
  if (candidate.code !== 'P2002') return false;
  if (!field) return true;
  const target = candidate.meta?.target;
  return Array.isArray(target)
    ? target.includes(field)
    : typeof target === 'string'
      ? target.includes(field)
      : false;
}
