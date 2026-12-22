import { Injectable, signal } from '@angular/core';

/**
 * A janela "Novo lançamento" fica no shell (abre de qualquer página).
 * Este service deixa qualquer um abri-la: o botão + da topbar, o atalho N e os estados vazios.
 */
@Injectable({ providedIn: 'root' })
export class NewTransactionService {
  readonly isOpen = signal(false);

  open(): void {
    this.isOpen.set(true);
  }
}
