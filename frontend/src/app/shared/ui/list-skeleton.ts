import { Component, computed, input } from '@angular/core';
import { Skeleton } from 'primeng/skeleton';

/**
 * Linhas "fantasma" com a forma de uma lista (bolinha, duas linhas de texto e o valor),
 * no lugar do spinner enquanto os dados não chegam.
 * <app-list-skeleton [rows]="5" />  ·  [avatar]="false" para listas sem ícone redondo.
 */
@Component({
  selector: 'app-list-skeleton',
  imports: [Skeleton],
  template: `
    @for (row of rowList(); track row) {
      <div class="flex items-center gap-3 px-4 py-3" [class.border-t]="row > 0" [class.border-surface]="row > 0">
        @if (avatar()) {
          <p-skeleton shape="circle" size="2rem" styleClass="shrink-0" />
        }
        <div class="flex flex-1 flex-col gap-2">
          <p-skeleton [width]="row % 2 ? '45%' : '60%'" height="0.9rem" />
          <p-skeleton [width]="row % 2 ? '30%' : '25%'" height="0.75rem" />
        </div>
        <p-skeleton width="5rem" height="0.9rem" />
      </div>
    }
  `,
  host: { class: 'block', 'aria-busy': 'true', 'aria-label': 'Carregando' },
})
export class ListSkeleton {
  readonly rows = input(4);
  readonly avatar = input(true);
  protected readonly rowList = computed(() => Array.from({ length: this.rows() }, (_, i) => i));
}
