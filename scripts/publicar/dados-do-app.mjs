// Os dados do site (os blocos, os lugares, os pontos do mapa, o After e as programações prontas) num
// arquivo só, o dados.json, que o app da loja baixa para mostrar o mesmo que o site, sem esperar versão
// nova na loja (app/src/app/loja/dados-do-site.ts). Roda dentro de app/, depois do `ng build`:
//   node ../scripts/publicar/dados-do-app.mjs dist/app/browser
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import ts from '../../app/node_modules/typescript/lib/typescript.js';

/** Muda junto com o FORMATO do dados-do-site.ts, se o formato dos dados mudar: o app antigo ignora o novo. */
const FORMATO = 1;

const ARQUIVOS = [
  'src/app/dados/blocos.ts',
  'src/app/dados/locais.ts',
  'src/app/dados/itinerarios.ts',
  'src/app/dados/pontos-dos-blocos.ts',
  'src/app/dados/estacoes-dos-blocos.ts',
  'src/app/dados/lugares-do-after.ts',
  'src/app/programacao/prontas-do-ano.ts',
];

/** A data do último commit que mexeu nesses dados: diz ao app qual lista é a mais nova. */
export function dataDosDados() {
  const data = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...ARQUIVOS], { encoding: 'utf8' }).trim();
  if (!data) {
    throw new Error('Não achei o commit que mexeu nos dados. O checkout precisa do histórico (fetch-depth: 0).');
  }
  return new Date(data).toISOString();
}

/** Tudo o que os arquivos de dados exportam, com o mesmo nome ("BLOCOS", "LOCAIS"…). */
async function lerOsDados() {
  const dados = {};
  for (const arquivo of ARQUIVOS) {
    const { outputText } = ts.transpileModule(readFileSync(arquivo, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    Object.assign(dados, await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`));
  }
  return dados;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const texto = JSON.stringify({ formato: FORMATO, atualizadoEm: dataDosDados(), ...(await lerOsDados()) });
  writeFileSync(join(process.argv[2], 'dados.json'), texto);
  console.log(`dados.json: ${Math.round(texto.length / 1024)} kB, de ${dataDosDados()}.`);
}
