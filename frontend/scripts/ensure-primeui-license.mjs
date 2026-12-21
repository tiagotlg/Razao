// Garante que src/app/primeui-license.ts existe antes de compilar (o arquivo real fica fora do git).
// - Com a variável de ambiente PRIMEUI_LICENSE (build do Docker / Railway): grava a chave nele.
// - Sem ela: copia o exemplo (sem chave), para um clone novo do projeto compilar mesmo assim.
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';

const target = new URL('../src/app/primeui-license.ts', import.meta.url);
const example = new URL('../src/app/primeui-license.example.ts', import.meta.url);
const key = process.env.PRIMEUI_LICENSE?.trim();

if (key) {
  writeFileSync(target, `export const PRIMEUI_LICENSE = ${JSON.stringify(key)};\n`);
  console.log('primeui-license.ts gravado a partir da variável PRIMEUI_LICENSE.');
} else if (!existsSync(target)) {
  copyFileSync(example, target);
  console.log('primeui-license.ts criado a partir do exemplo (sem chave). Cole a sua chave nele.');
}
