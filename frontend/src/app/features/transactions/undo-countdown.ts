import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, input, output, signal } from '@angular/core';

const TICK_MS = 100;

/**
 * Contagem regressiva do toast "Desfazer": mostra os segundos que faltam e uma barra que encolhe.
 * Pausa enquanto o mouse está em cima do toast: ninguém perde o prazo lendo.
 * Quando chega a zero, avisa (expired) e o toast fecha, o que dispara a exclusão de verdade.
 */
@Component({
  selector: 'app-undo-countdown',
  template: `
    <span class="tabular-nums text-xs opacity-80" aria-live="off">{{ seconds() }}s</span>
    <!-- A barra encolhe junto com o tempo -->
    <span class="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-current opacity-40"
      [style.transform]="'scaleX(' + fraction() + ')'"></span>
  `,
})
export class UndoCountdown {
  readonly durationMs = input.required<number>();
  readonly expired = output<void>();

  private readonly paused = signal(false);

  private readonly remaining = signal<number | null>(null);
  protected readonly seconds = computed(() => Math.ceil((this.remaining() ?? this.durationMs()) / 1000));
  protected readonly fraction = computed(() => (this.remaining() ?? this.durationMs()) / this.durationMs());

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const timer = setInterval(() => this.tick(), TICK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));

    // O mouse em cima do toast inteiro (não só da contagem) pausa
    afterNextRender(() => {
      const toast = host.closest('.p-toast-message') ?? host;
      toast.addEventListener('mouseenter', () => this.paused.set(true));
      toast.addEventListener('mouseleave', () => this.paused.set(false));
    });
  }

  private done = false;

  private tick(): void {
    if (this.paused() || this.done) return;
    const next = Math.max(0, (this.remaining() ?? this.durationMs()) - TICK_MS);
    this.remaining.set(next);
    if (next === 0) {
      this.done = true; // avisa uma vez só
      this.expired.emit();
    }
  }
}
