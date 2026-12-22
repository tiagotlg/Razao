import { Component, input } from '@angular/core';

/**
 * Estado vazio: ícone, título, texto curto e (opcional) botões de ação no ng-content.
 * <app-empty-state icon="pi pi-receipt" title="Nenhum lançamento" description="...">
 *   <p-button label="Novo lançamento" ... />
 * </app-empty-state>
 */
@Component({
  selector: 'app-empty-state',
  template: `
    <span class="flex size-12 items-center justify-center rounded-full bg-emphasis text-muted-color">
      <i [class]="icon() + ' text-xl'" aria-hidden="true"></i>
    </span>
    <div class="flex flex-col gap-1">
      <p class="font-medium">{{ title() }}</p>
      @if (description()) {
        <p class="text-sm text-muted-color">{{ description() }}</p>
      }
    </div>
    <div class="flex flex-wrap justify-center gap-2 empty:hidden"><ng-content /></div>
  `,
  host: { class: 'flex flex-col items-center gap-3 px-4 py-8 text-center' },
})
export class EmptyState {
  readonly icon = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input<string>();
}
