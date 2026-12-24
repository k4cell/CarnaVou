/** A cor do texto da página (`--texto`, em styles.scss): a marca da linha tem que deixar ele ler bem. */
const COR_DO_TEXTO = '#121214';
/** O contraste que o texto pequeno pede (WCAG, nível AA). */
const CONTRASTE_MINIMO = 4.5;
/**
 * Quanto da cor da linha vai na marca (o resto é branco). As linhas de cor clara (amarela, laranja, coral,
 * turquesa, esmeralda) aguentam a cor forte; as de cor escura (azul, verde, lilás, rubi, diamante, safira)
 * ficam mais clarinhas, para ler no sol. A divisa é a luminância da cor da linha.
 */
const FORCA_DA_CLARA = 70;
const FORCA_DA_ESCURA = 50;
const LUMINANCIA_DA_ESCURA = 0.25;
/**
 * A Linha 3-Vermelha ganha um vermelho mais vermelho que o do mapa (que puxa para o rosa): o vermelho
 * Ferrari (rosso corsa), um pouco transparente.
 */
const MARCAS_A_MAO: Readonly<Record<string, { cor: string; forca: number }>> = {
  'Linha 3-Vermelha': { cor: '#d40000', forca: 60 },
};

/** A marca de uma linha: a cor e quanto dela vai na marca, já como o CSS usa ("60%"). */
export interface MarcaDaLinha {
  cor: string;
  forca: string;
}

function canais(cor: string): number[] {
  return [1, 3, 5].map((inicio) => parseInt(cor.slice(inicio, inicio + 2), 16));
}

function luminancia(rgb: number[]): number {
  const [r, g, b] = rgb.map((canal) => {
    const valor = canal / 255;
    return valor <= 0.03928 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: number[], b: number[]): number {
  const [clara, escura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (clara + 0.05) / (escura + 0.05);
}

/**
 * A cor e a força da marca de uma linha de metrô ou trem. Se a força escolhida deixar o texto escuro difícil
 * de ler, ela baixa de 5 em 5 até o contraste do texto pequeno.
 */
export function marcaDaLinha(nome: string, corDoMapa: string): MarcaDaLinha {
  const linha = canais(MARCAS_A_MAO[nome]?.cor ?? corDoMapa);
  const escolhida =
    MARCAS_A_MAO[nome]?.forca ?? (luminancia(linha) < LUMINANCIA_DA_ESCURA ? FORCA_DA_ESCURA : FORCA_DA_CLARA);
  const texto = canais(COR_DO_TEXTO);
  let forca = escolhida;
  for (; forca > 0; forca -= 5) {
    const marca = linha.map((canal) => Math.round((canal * forca + 255 * (100 - forca)) / 100));
    if (contraste(marca, texto) >= CONTRASTE_MINIMO) {
      break;
    }
  }
  return { cor: MARCAS_A_MAO[nome]?.cor ?? corDoMapa, forca: `${forca}%` };
}
