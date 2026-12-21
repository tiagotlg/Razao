import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validador do FormGroup inteiro (e não de um campo só), porque compara dois campos:
 * "password" e "confirm" precisam ser iguais.
 * Devolve { passwordsMismatch: true } quando são diferentes, ou null quando está tudo certo.
 * Com a confirmação ainda vazia, não reclama: quem avisa disso é o Validators.required do campo.
 */
export const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value as string;
  const confirm = group.get('confirm')?.value as string;

  if (confirm && password !== confirm) return { passwordsMismatch: true }
  return null;
};
