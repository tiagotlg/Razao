import { Directive, effect, ElementRef, inject, input, untracked } from '@angular/core';

/**
 * Roda uma animação CSS de novo toda vez que a "chave" muda, sem recriar o conteúdo.
 * <div [appReplayAnimation]="view().key" [replayClass]="view().animation"> → o mês novo entra deslizando.
 * Na primeira vez não anima (a página só aparece).
 */
@Directive({ selector: '[appReplayAnimation]' })
export class ReplayAnimation {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly appReplayAnimation = input.required<string | number>();
  /** Classe com a animação (ex.: razao-slide-next). */
  readonly replayClass = input('razao-fade-in');

  private previousKey: string | number | undefined;
  private currentClass: string | null = null;

  constructor() {
    effect(() => {
      const key = this.appReplayAnimation();
      const cls = this.replayClass();
      untracked(() => {
        if (this.previousKey !== undefined && key !== this.previousKey) this.play(cls);
        this.previousKey = key;
      });
    });
  }

  private play(cls: string): void {
    if (this.currentClass) this.el.classList.remove(this.currentClass);
    void this.el.offsetWidth; // reinicia a animação mesmo se a classe for a mesma da última vez
    this.el.classList.add(cls);
    this.currentClass = cls;
  }
}
