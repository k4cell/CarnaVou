import { ENDERECO_DO_SITE } from '../divulgacao/endereco-do-site';

/**
 * O caminho de um link do carnavou.app dentro do app, com o que vem depois do "?" e do "#" (é ali que
 * uma programação mandada por alguém leva os blocos). `null` se o link não é do site.
 */
export function caminhoDoLink(link: string): string | null {
  let endereco: URL;
  try {
    endereco = new URL(link);
  } catch {
    return null;
  }
  if (endereco.origin !== new URL(ENDERECO_DO_SITE).origin) {
    return null;
  }
  const pagina = endereco.pathname.replace(/\/+$/, '') || '/';
  return `${pagina}${endereco.search}${endereco.hash}`;
}
