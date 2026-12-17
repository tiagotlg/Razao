import { Component, input } from '@angular/core';

/** Placeholder das páginas que ainda não têm conteúdo. */
@Component({
  selector: 'app-under-construction',
  template: `
    <div class="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <i class="pi pi-wrench text-4xl text-muted-color"></i>
      <h2 class="text-xl font-semibold">{{ title() }} em construção</h2>
      <p class="text-muted-color max-w-md">{{ description() }}</p>
    </div>
  `,
})
export class UnderConstruction {
  readonly title = input.required<string>();
  readonly description = input('');
}
