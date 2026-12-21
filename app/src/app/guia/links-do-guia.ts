import { LOCAIS } from '../dados/locais';
import { ARTIGOS } from './artigos';
import { INDICE_DO_GUIA } from './indice';
import { pedacosDoTexto, textosDoArtigo } from './texto';

/** As telas do app que não dependem dos dados do ano. */
const TELAS_FIXAS = ['/', '/descobrir', '/programacao', '/after', '/mapa', '/sobre', '/privacidade', '/termos', '/guia'];

/** Os links do texto dos artigos para telas do app, com o artigo onde estão. */
export function linksInternosDoGuia(): { artigo: string; endereco: string }[] {
  return Object.entries(ARTIGOS).flatMap(([artigo, conteudo]) =>
    textosDoArtigo(conteudo)
      .flatMap(pedacosDoTexto)
      .filter((pedaco) => pedaco.interno && pedaco.endereco)
      .map((pedaco) => ({ artigo, endereco: pedaco.endereco! })),
  );
}

/**
 * Os links dos artigos que levam a uma tela que não existe, como um lugar que saiu dos dados do ano.
 * Os testes usam isto para o texto do guia não ficar para trás quando os dados mudam.
 */
export function linksQueNaoExistem(): string[] {
  const lugares = new Set(LOCAIS.map((local) => `/local/${local.id}`));
  const artigos = new Set(INDICE_DO_GUIA.map((artigo) => `/guia/${artigo.id}`));
  return linksInternosDoGuia()
    .filter(({ endereco }) => !TELAS_FIXAS.includes(endereco) && !lugares.has(endereco) && !artigos.has(endereco))
    .map(({ artigo, endereco }) => `${artigo}: ${endereco}`);
}
