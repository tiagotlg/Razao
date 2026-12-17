import { Account } from '../../features/accounts/account.models';

/** Valor da opção "Todas as contas" no dropdown (o p-select trata null como "nada escolhido"). */
export const ALL_ACCOUNTS = 'all';

export interface AccountOption {
  label: string;
  /** Id da conta, ou ALL_ACCOUNTS. */
  value: string;
  /** Cor da conta (bolinha ao lado do nome). Sem cor = opção "Todas". */
  color?: string;
}

export interface AccountOptionGroup {
  label: string;
  items: AccountOption[];
}

export const ALL_ACCOUNTS_OPTION: AccountOption = { label: 'Todas as contas', value: ALL_ACCOUNTS };

export function toOption(account: Account): AccountOption {
  return { label: account.name, value: account.id, color: account.color };
}

/**
 * Monta os grupos do dropdown da topbar:
 *   "Visão geral" -> só a opção "Todas as contas" (sempre aparece)
 *   "Contas"      -> as contas ativas
 *   "Arquivadas"  -> as arquivadas, no fim
 * Grupos de contas vazios não aparecem. A ordem das contas é a da API (por nome).
 */
export function buildAccountGroups(accounts: readonly Account[]): AccountOptionGroup[] {
  const ativas = accounts.filter(o => !o.isArchived);
  const arquivadas = accounts.filter(o => o.isArchived);
  const groups: AccountOptionGroup[] = [];

  groups.push({label: 'Visão geral', items: [ALL_ACCOUNTS_OPTION] })

  if (ativas.length > 0) {
    groups.push({label: 'Contas', items: ativas.map((a) => toOption(a))})
  }

  if (arquivadas.length > 0) {
    groups.push({label: 'Arquivadas', items: arquivadas.map((a) => toOption(a))})
  }

  return groups;
}
