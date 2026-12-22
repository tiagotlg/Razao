import { afterNextRender, Component, computed, input, signal } from '@angular/core';

/**
 * Ícone que troca com crossfade e blur: o antigo some desfocando enquanto o novo aparece nítido.
 * <app-swap-icon [icon]="isDark ? 'pi pi-sun' : 'pi pi-moon'" />
 *
 * Como funciona: o @for tem um item só, "rastreado" pelo próprio nome do ícone. Trocou o ícone →
 * o Angular remove o <i> antigo (animate.leave) e cria um novo (animate.enter). Os dois ficam
 * na mesma célula do grid durante a troca, um em cima do outro.
 */
@Component({
  selector: 'app-swap-icon',
  template: `
    @for (current of [icon()]; track current) {
      <i [class]="current" [animate.enter]="enterClass()" animate.leave="razao-icon-out" aria-hidden="true"></i>
    }
  `,
  styles: `
    :host { display: inline-grid; place-items: center; }
    :host > i { grid-area: 1 / 1; }
  `,
})
export class SwapIcon {
  readonly icon = input.required<string>();

  /** Na primeira renderização o ícone só aparece (sem animar ao abrir a página). */
  private readonly ready = signal(false);
  protected readonly enterClass = computed(() => (this.ready() ? 'razao-icon-in' : ''));

  constructor() {
    afterNextRender(() => this.ready.set(true));
  }
}
