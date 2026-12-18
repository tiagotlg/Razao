/** Resposta paginada da API (PagedResult<T> no backend). page começa em 1. */
export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}
