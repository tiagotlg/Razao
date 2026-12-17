import { Component } from '@angular/core';

import { UnderConstruction } from '../../shared/under-construction/under-construction';

@Component({
  selector: 'app-accounts',
  imports: [UnderConstruction],
  template: `<app-under-construction title="Contas" description="Suas contas com saldo atual: criar, editar, arquivar e excluir (Etapa 8)." />`,
})
export class Accounts {}
