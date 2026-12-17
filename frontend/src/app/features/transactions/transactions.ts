import { Component } from '@angular/core';

import { UnderConstruction } from '../../shared/under-construction/under-construction';

@Component({
  selector: 'app-transactions',
  imports: [UnderConstruction],
  template: `<app-under-construction title="Lançamentos" description="Tabela com filtros para encontrar, criar, editar e excluir lançamentos (Etapa 8)." />`,
})
export class Transactions {}
