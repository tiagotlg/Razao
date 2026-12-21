import { httpResource } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';

import { AuthService } from './auth.service';

interface Me {
  email: string;
  isAdmin: boolean;
}

/** Quem está logado (e-mail e se é o administrador). Recarrega sozinho ao entrar e sair. */
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private readonly auth = inject(AuthService);

  private readonly me = httpResource<Me>(() => (this.auth.isAuthenticated() ? '/api/auth/me' : undefined));

  readonly email = computed(() => (this.me.hasValue() ? this.me.value().email : null));
  readonly isAdmin = computed(() => this.me.hasValue() && this.me.value().isAdmin);
}
