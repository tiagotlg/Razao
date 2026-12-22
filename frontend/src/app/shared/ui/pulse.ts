import { Directive, effect, ElementRef, inject, input, untracked } from '@angular/core';

const PULSE_CLASS = 'razao-pulse';

/**
 * Pulso de confirmação: o elemento cresce um pouco e volta, com um brilho na cor primária.
 * <p-button [appPulse]="savedCount()" /> → pulsa toda vez que o número muda (0 = não pulsa).
 * Um contador (e não um boolean) permite pulsar várias vezes seguidas.
 */
@Directive({
  selector: '[appPulse]',
  host: { '(animationend)': 'onAnimationEnd($event)' },
})
export class Pulse {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly appPulse = input(0);

  constructor() {
    effect(() => {
      if (this.appPulse() === 0) return;
      untracked(() => this.restart());
    });
  }

  private restart(): void {
    this.el.classList.remove(PULSE_CLASS);
    void this.el.offsetWidth; // força o navegador a "esquecer" a animação, para ela rodar de novo
    this.el.classList.add(PULSE_CLASS);
  }

  protected onAnimationEnd(event: AnimationEvent): void {
    if (event.animationName === 'razao-pulse') this.el.classList.remove(PULSE_CLASS);
  }
}
