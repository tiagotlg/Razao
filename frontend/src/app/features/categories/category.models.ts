/** Espelho do CategoryDto da API (Razao.Application.Categories.CategoryDto). */
export type CategoryKind = 'Income' | 'Expense';

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  /** Nome do PrimeIcons sem o "pi-" (ex.: "shopping-cart"). */
  icon: string;
  color: string;
  /** Categoria padrão (criada pelo seed): pode editar, não pode excluir. */
  isSystem: boolean;
  /** Algum lançamento usa esta categoria: o nome fica travado e ela não pode ser excluída. */
  isInUse: boolean;
}

/** Corpo do POST /api/categories (CreateCategoryRequest). */
export interface CategoryInput {
  name: string;
  kind: CategoryKind;
  icon: string | null;
  color: string | null;
}

/** Corpo do PUT /api/categories/{id} (UpdateCategoryRequest): o tipo não muda depois de criada. */
export type CategoryUpdateInput = Omit<CategoryInput, 'kind'>;
