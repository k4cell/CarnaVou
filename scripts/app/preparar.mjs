// Deixa o build do app da loja (ng build --configuration production,loja) pronto para o Capacitor levar
// para dentro do pacote. Roda dentro de app/.
// - a casca vazia (index.csr.html) vira o index.html: ela abre qualquer tela;
// - o MapLibre passa a terminar em .js (veja mapa/maplibre.ts);
// - sai o que só serve para o site.
import { existsSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const PASTA = 'dist/loja/browser';
const no = (arquivo) => join(PASTA, arquivo);

if (existsSync(no('index.csr.html'))) {
  rmSync(no('index.html'), { force: true });
  renameSync(no('index.csr.html'), no('index.html'));
}
for (const nome of ['maplibre-gl', 'maplibre-gl-worker']) {
  renameSync(no(`mapa/${nome}.mjs`), no(`mapa/${nome}.js`));
}
for (const arquivo of ['.well-known', 'ads.txt', 'compartilhar.jpg', 'correcoes.json', 'manifest.webmanifest']) {
  rmSync(no(arquivo), { recursive: true, force: true });
}
if (!existsSync(no('index.html'))) {
  throw new Error('O build do app saiu sem o index.html.');
}
console.log('App pronto para o Capacitor.');
