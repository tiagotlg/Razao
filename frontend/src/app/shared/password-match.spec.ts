import { FormControl, FormGroup } from '@angular/forms';

import { passwordsMatch } from './password-match';

function form(password: string, confirm: string) {
  return new FormGroup({ password: new FormControl(password), confirm: new FormControl(confirm) }, { validators: passwordsMatch });
}

describe('passwordsMatch', () => {
  it('aceita senhas iguais', () => {
    expect(form('Senha@123', 'Senha@123').errors).toBeNull();
  });

  it('recusa senhas diferentes', () => {
    expect(form('Senha@123', 'Senha@124').errors).toEqual({ passwordsMismatch: true });
  });

  it('diferença de maiúscula também conta', () => {
    expect(form('Senha@123', 'senha@123').errors).toEqual({ passwordsMismatch: true });
  });

  it('não reclama enquanto a confirmação está vazia', () => {
    expect(form('Senha@123', '').errors).toBeNull();
  });

  it('volta a aceitar quando a confirmação é corrigida', () => {
    const f = form('Senha@123', 'errada');
    f.controls.confirm.setValue('Senha@123');

    expect(f.errors).toBeNull();
  });
});
