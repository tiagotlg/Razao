export interface NavItem {
  label: string;
  icon: string;
  route: string;
  /** Só a rota raiz precisa de "exact"; senão o Dashboard ficaria ativo em todas as páginas. */
  exact?: boolean;
  /** Só aparece para o administrador. */
  adminOnly?: boolean;
}

/** O menu lateral (e o título da topbar) saem desta lista. */
export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: 'pi pi-th-large', route: '/', exact: true },
  { label: 'Extrato', icon: 'pi pi-list', route: '/extrato' },
  { label: 'Lançamentos', icon: 'pi pi-arrow-right-arrow-left', route: '/lancamentos' },
  { label: 'Contas', icon: 'pi pi-building-columns', route: '/contas' },
  { label: 'Categorias', icon: 'pi pi-tags', route: '/categorias' },
  { label: 'Usuários', icon: 'pi pi-users', route: '/usuarios', adminOnly: true },
];
