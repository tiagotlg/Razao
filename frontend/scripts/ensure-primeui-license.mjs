// Cria src/app/primeui-license.ts a partir do exemplo, se ainda não existir.
// Assim um clone novo do projeto compila mesmo sem a chave (o arquivo real fica fora do git).
import { copyFileSync, existsSync } from 'node:fs';

const target = new URL('../src/app/primeui-license.ts', import.meta.url);
const example = new URL('../src/app/primeui-license.example.ts', import.meta.url);

if (!existsSync(target)) {
  copyFileSync(example, target);
  console.log('primeui-license.ts criado a partir do exemplo (sem chave). Cole a sua chave nele.');
}
