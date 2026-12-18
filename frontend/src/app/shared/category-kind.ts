import { CategoryKind } from '../features/categories/category.models';

/** Nomes em português dos tipos de categoria (o enum CategoryKind do backend). */
const CATEGORY_KIND_LABELS: Record<CategoryKind, string> = {
  Income: 'Receita',
  Expense: 'Despesa',
};

/** Opções para o p-selectbutton do formulário de categoria. */
export const CATEGORY_KIND_OPTIONS = (Object.keys(CATEGORY_KIND_LABELS) as CategoryKind[]).map((value) => ({
  value,
  label: CATEGORY_KIND_LABELS[value],
}));

export function categoryKindLabel(kind: CategoryKind): string {
  return CATEGORY_KIND_LABELS[kind] ?? kind;
}
