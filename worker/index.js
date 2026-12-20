// O Worker do carnavou.app. Os arquivos do site a Cloudflare entrega sozinha, sem passar por aqui: este
// código só recebe os relatórios de erro do app (POST /erros, veja app/src/app/erros/registro-de-erros.ts)
// e, para um endereço que não é arquivo, devolve o mesmo que os arquivos (o 404.html, com o status 404).
//
// Cada relatório vira uma linha nos registros do Worker (painel da Cloudflare → Workers & Pages →
// carnavou → Logs), que o plano grátis guarda por 3 dias. O IP e a localização de quem mandou não
// entram: só os campos abaixo, cortados no tamanho máximo.

/** Um relatório de verdade tem menos de 3 kB. */
const TAMANHO_MAXIMO = 8 * 1024;

/** Os campos aceitos e o tamanho máximo de cada um. */
const CAMPOS = { versao: 40, pagina: 200, mensagem: 300, pilha: 2000, navegador: 300 };

const resposta = (status, cabecalhos) => new Response(null, { status, headers: cabecalhos });

/** Só os campos conhecidos, como texto e cortados; `null` se não for um relatório. */
export function lerRelatorio(texto) {
  let dados;
  try {
    dados = JSON.parse(texto);
  } catch {
    return null;
  }
  if (!dados || typeof dados !== 'object' || typeof dados.mensagem !== 'string' || !dados.mensagem) {
    return null;
  }
  const relatorio = {};
  for (const [campo, tamanho] of Object.entries(CAMPOS)) {
    relatorio[campo] = typeof dados[campo] === 'string' ? dados[campo].slice(0, tamanho) : '';
  }
  return relatorio;
}

export default {
  async fetch(pedido, env) {
    if (new URL(pedido.url).pathname !== '/erros') {
      return env.ASSETS.fetch(pedido);
    }
    if (pedido.method !== 'POST') {
      return resposta(405, { Allow: 'POST' });
    }
    const tamanho = Number(pedido.headers.get('Content-Length'));
    if (!tamanho || tamanho > TAMANHO_MAXIMO) {
      return resposta(413);
    }
    const relatorio = lerRelatorio(await pedido.text());
    if (!relatorio) {
      return resposta(400);
    }
    console.log({ tipo: 'erro-do-app', ...relatorio });
    return resposta(204);
  },
};
