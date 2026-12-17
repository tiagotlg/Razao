import { Component } from '@angular/core';

import { UnderConstruction } from '../../shared/under-construction/under-construction';

@Component({
  selector: 'app-statement',
  imports: [UnderConstruction],
  template: `<app-under-construction title="Extrato" description="Histórico do mês por dia, com o saldo do dia (Etapa 8)." />`,
})
export class Statement {}
