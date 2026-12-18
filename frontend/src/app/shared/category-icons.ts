/**
 * Ícones que podem ser escolhidos para uma categoria.
 * A API guarda só o nome do PrimeIcons sem o "pi-" (ex.: "shopping-cart"); a classe CSS é "pi pi-shopping-cart".
 * Inclui todos os ícones das categorias padrão (CategorySeeder) e alguns extras.
 */
export const CATEGORY_ICON_OPTIONS: { value: string; label: string }[] = [
  { value: 'tag', label: 'Etiqueta' },
  { value: 'shop', label: 'Loja / restaurante' },
  { value: 'shopping-cart', label: 'Mercado' },
  { value: 'shopping-bag', label: 'Compras' },
  { value: 'home', label: 'Casa' },
  { value: 'car', label: 'Carro' },
  { value: 'truck', label: 'Frete / mudança' },
  { value: 'heart', label: 'Saúde' },
  { value: 'graduation-cap', label: 'Educação' },
  { value: 'book', label: 'Livros' },
  { value: 'ticket', label: 'Lazer' },
  { value: 'video', label: 'Streaming' },
  { value: 'sync', label: 'Assinatura' },
  { value: 'receipt', label: 'Conta / boleto' },
  { value: 'bolt', label: 'Energia' },
  { value: 'wifi', label: 'Internet' },
  { value: 'mobile', label: 'Celular' },
  { value: 'building-columns', label: 'Impostos / banco' },
  { value: 'money-bill', label: 'Dinheiro' },
  { value: 'credit-card', label: 'Cartão' },
  { value: 'gift', label: 'Presente' },
  { value: 'users', label: 'Família' },
  { value: 'wrench', label: 'Manutenção' },
  { value: 'globe', label: 'Viagem' },
  { value: 'wallet', label: 'Salário' },
  { value: 'briefcase', label: 'Trabalho' },
  { value: 'chart-line', label: 'Rendimentos' },
  { value: 'undo', label: 'Reembolso' },
  { value: 'plus-circle', label: 'Outras receitas' },
  { value: 'ellipsis-h', label: 'Outros' },
];

/** Classe CSS do ícone de uma categoria: "shopping-cart" → "pi pi-shopping-cart". */
export function categoryIconClass(icon: string): string {
  return `pi pi-${icon}`;
}
