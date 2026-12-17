import { Component } from '@angular/core';

import { UnderConstruction } from '../../shared/under-construction/under-construction';

@Component({
  selector: 'app-dashboard',
  imports: [UnderConstruction],
  template: `<app-under-construction title="Dashboard" description="Cards do mês, gastos por categoria, evolução de 12 meses e últimos lançamentos (Etapa 9)." />`,
})
export class Dashboard {}
