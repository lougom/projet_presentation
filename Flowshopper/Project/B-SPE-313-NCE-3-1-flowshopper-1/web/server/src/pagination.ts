import { badRequest } from './errors.ts';

// Pagination par page, commune à toutes les listes (docs/api-conventions.md) : ?page=1&pageSize=24
export function parsePagination(q: Record<string, unknown>, defaultPageSize = 24) {
  const page = q.page === undefined ? 1 : Number(q.page);
  const pageSize = q.pageSize === undefined ? defaultPageSize : Number(q.pageSize);
  if (!Number.isInteger(page) || page < 1) {
    throw badRequest('invalid_parameter', 'page doit être un entier à partir de 1', { parameter: 'page' });
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw badRequest('invalid_parameter', 'pageSize doit être un entier entre 1 et 100', { parameter: 'pageSize' });
  }
  return { page, pageSize, offset: (page - 1) * pageSize };
}
