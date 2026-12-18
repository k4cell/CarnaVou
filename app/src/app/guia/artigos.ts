import { CARNAVAL_DE_RUA_DE_SAO_PAULO } from './artigos/carnaval-de-rua-de-sao-paulo';
import { COMO_CHEGAR_AOS_BLOCOS } from './artigos/como-chegar-aos-blocos';
import { COMO_USAR_O_CARNAVOU } from './artigos/como-usar-o-carnavou';
import { MEGABLOCOS } from './artigos/megablocos';
import { O_QUE_LEVAR_PARA_O_BLOCO } from './artigos/o-que-levar-para-o-bloco';
import { SEGURANCA_NO_BLOCO } from './artigos/seguranca-no-bloco';
import { ConteudoDoArtigo } from './texto';

/**
 * O texto de cada artigo do guia, pelo id do índice (indice.ts). Só é baixado quando alguém abre um
 * artigo. Cada fato tem a fonte no fim do artigo; o que não tem fonte é dica, nunca dado.
 */
export const ARTIGOS: Readonly<Record<string, ConteudoDoArtigo>> = {
  'carnaval-de-rua-de-sao-paulo': CARNAVAL_DE_RUA_DE_SAO_PAULO,
  'como-chegar-aos-blocos': COMO_CHEGAR_AOS_BLOCOS,
  'o-que-levar-para-o-bloco': O_QUE_LEVAR_PARA_O_BLOCO,
  'seguranca-no-bloco': SEGURANCA_NO_BLOCO,
  megablocos: MEGABLOCOS,
  'como-usar-o-carnavou': COMO_USAR_O_CARNAVOU,
};
