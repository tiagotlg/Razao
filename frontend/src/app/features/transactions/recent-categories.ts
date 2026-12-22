import { computed, inject, Injectable, signal } from '@angular/core';

import { CurrentUserService } from '../../core/auth/current-user.service';

/** Quantas categorias aparecem no grupo "Recentes" do formulário. */
export const RECENT_CATEGORIES_LIMIT = 5;
const STORAGE_PREFIX = 'razao.recentCategories.';

/** Põe a categoria no começo da lista (sem repetir) e corta no limite. */
export function pushRecent(ids: readonly string[], id: string, limit = RECENT_CATEGORIES_LIMIT): string[] {
  return [id, ...ids.filter((existing) => existing !== id)].slice(0, limit);
}

/**
 * Separa as categorias em "Recentes" (na ordem de uso) e "Outras" (na ordem normal).
 * Uma categoria recente que não está mais nas opções (excluída, ou do outro tipo) é ignorada.
 */
export function splitByRecent<T extends { id: string }>(options: readonly T[], recentIds: readonly string[]) {
  const byId = new Map(options.map((option) => [option.id, option]));
  const recent = recentIds.map((id) => byId.get(id)).filter((option): option is T => option !== undefined);
  const recentSet = new Set(recent.map((option) => option.id));
  return { recent, others: options.filter((option) => !recentSet.has(option.id)) };
}

/**
 * Últimas categorias usadas, salvas no navegador. A chave inclui o e-mail de quem está logado:
 * duas pessoas no mesmo computador não misturam as recentes.
 */
@Injectable({ providedIn: 'root' })
export class RecentCategoriesService {
  private readonly currentUser = inject(CurrentUserService);

  /** Muda a cada uso, para quem lê ids() recalcular. */
  private readonly version = signal(0);

  private readonly storageKey = computed(() => {
    const email = this.currentUser.email();
    return email ? STORAGE_PREFIX + email.toLowerCase() : null;
  });

  readonly ids = computed<string[]>(() => {
    this.version();
    const key = this.storageKey();
    if (!key) return [];
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return []; // JSON corrompido: começa do zero
    }
  });

  use(categoryId: string): void {
    const key = this.storageKey();
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(pushRecent(this.ids(), categoryId)));
    this.version.update((v) => v + 1);
  }
}
